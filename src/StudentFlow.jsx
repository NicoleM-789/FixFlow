// src/StudentFlow.jsx
import { useState, useRef, useEffect } from 'react'
import './student.css'
import { useSpeech, LANGUAGES } from './useSpeech.js'
import { parseComplaint } from './api.js'
import { blockFromBackend, guessCategory, guessUrgency, fallbackTitle } from './data.js' // CHANGED
import StudentHome from './StudentHome.jsx'
import { VoiceScreen, WriteScreen } from './StudentCompose.jsx'
import StudentReview from './StudentReview.jsx'
import StudentTrack from './StudentTrack.jsx'

let keyCounter = 0
function newKey() {
  keyCounter += 1
  return `issue-${keyCounter}`
}

// CHANGED: now guesses category and urgency and auto-fills a title like "Plumbing issue, B-204"
function blankIssue(details = '', place) {
  const category = guessCategory(details)
  return {
    key: newKey(),
    title: place ? fallbackTitle(category, place.block, place.room) : '',
    details,
    category,
    urgency: guessUrgency(details),
  }
}

const EMPTY_REVIEW = { status: 'idle', issues: [], message: '', clarification: '' }

function StudentFlow({ student, tickets, screen, setScreen, onCreateTickets, onReopen }) {
  const speech = useSpeech()

  const [language, setLanguage] = useState('hinglish')
  const [text, setText] = useState('') // the complaint text (typed, or taken from the microphone)
  const [source, setSource] = useState('voice') // 'voice' or 'typed'
  const [place, setPlace] = useState({ block: student.block, room: student.room })
  const [review, setReview] = useState(EMPTY_REVIEW)
  const [formError, setFormError] = useState('')
  const [awaitingStop, setAwaitingStop] = useState(false)
  const [selectedId, setSelectedId] = useState(null)
  const [justCreated, setJustCreated] = useState([])
  const [justMerged, setJustMerged] = useState([])
  const [submitting, setSubmitting] = useState(false)
  const runRef = useRef(0) // lets us ignore an old AI answer if a newer request was made

  const languageInfo = LANGUAGES.find((l) => l.id === language)

  // Switch the microphone off whenever the student is not on the voice screen.
  useEffect(() => {
    if (screen !== 'voice' && speech.listening) speech.stop()
  }, [screen, speech.listening]) // eslint-disable-line react-hooks/exhaustive-deps

  // After "Stop & review": wait until the microphone has really stopped, then read the final text.
  useEffect(() => {
    if (awaitingStop && !speech.listening) {
      setAwaitingStop(false)
      runReview(speech.transcript, 'voice')
    }
  }, [awaitingStop, speech.listening]) // eslint-disable-line react-hooks/exhaustive-deps

  function resetDraft() {
    speech.reset()
    setText('')
    setReview(EMPTY_REVIEW)
    setFormError('')
    setAwaitingStop(false)
    setSubmitting(false)
    setPlace({ block: student.block, room: student.room })
  }

  // ---------- Navigation ----------

  function goHome() {
    resetDraft()
    setJustCreated([])
    setScreen('home')
  }

  function startVoice() {
    // Called from a button click, which the browser needs before it allows the microphone.
    resetDraft()
    setSource('voice')
    setScreen('voice')
    speech.start(languageInfo.code)
  }

  function startWrite() {
    resetDraft()
    setSource('typed')
    setScreen('write')
  }

  function voiceToWrite() {
    const heard = speech.transcript
    speech.reset()
    setText(heard)
    setSource('typed')
    setScreen('write')
  }

  function writeToVoice() {
    speech.reset()
    speech.setTranscript(text)
    setSource('voice')
    setScreen('voice')
    speech.start(languageInfo.code)
  }

  function openTicket(ticket) {
    setSelectedId(ticket.id)
    setJustCreated([])
    setScreen('track')
  }

  function stopAndReview() {
    if (speech.listening) {
      setAwaitingStop(true)
      speech.stop()
    } else {
      runReview(speech.transcript, 'voice')
    }
  }

  // ---------- Asking the AI ----------

  async function runReview(rawText, from) {
    const clean = rawText.trim()
    if (!clean) return

    runRef.current += 1
    const thisRun = runRef.current

    setText(clean)
    setSource(from)
    setFormError('')
    setReview({ status: 'loading', issues: [], message: '', clarification: '' })
    setScreen('review')

    try {
      const result = await parseComplaint({
        transcript: clean,
        block: `Block ${place.block}`,
        room: place.room,
      })
      if (thisRun !== runRef.current) return

      const found = Array.isArray(result.issues) ? result.issues : []
      const issues = found.length
        ? found.map((item) => ({
            key: newKey(),
            title: item.description,
            details: found.length === 1 ? clean : '',
            category: item.category,
            urgency: item.urgency,
          }))
        : [blankIssue(clean, place)] // CHANGED

      setPlace({
        block: blockFromBackend(result.block) || place.block,
        room: result.room || place.room,
      })
      setReview({
        status: 'ready',
        issues,
        message: '',
        clarification: result.needsClarification ? result.clarificationQuestion || '' : '',
      })
    } catch {
      // CHANGED: if the AI is down, go straight to a pre-filled review instead of an error screen.
      if (thisRun !== runRef.current) return
      setReview({
        status: 'ready',
        issues: [blankIssue(clean, place)],
        message: '',
        clarification: 'The AI is unavailable, so a basic title was filled in. Please check the title, category and urgency.',
      })
    }
  }

  // The manual fallback: works even when the AI or the backend is unavailable.
  function fillManually() {
    setReview({
      status: 'ready',
      issues: [blankIssue(text, place)], // CHANGED
      message: '',
      clarification: 'You are filling in the details yourself. Please check the title, category and urgency.',
    })
  }

  // ---------- Editing the review ----------

  function updateIssue(key, patch) {
    setReview((current) => ({
      ...current,
      issues: current.issues.map((i) => (i.key === key ? { ...i, ...patch } : i)),
    }))
  }

  function removeIssue(key) {
    setReview((current) => ({
      ...current,
      issues: current.issues.length > 1 ? current.issues.filter((i) => i.key !== key) : current.issues,
    }))
  }

  // Only now are tickets actually saved.
  async function submit() {
    setFormError('')
    if (!place.room.trim()) {
      setFormError('Please enter your room number.')
      return
    }
    if (review.issues.some((i) => !i.title.trim())) {
      setFormError('Please give every issue a short title.')
      return
    }

    const languageLabel = source === 'voice' ? languageInfo.label : 'Typed'
    setSubmitting(true)
    try {
      const outcomes = await onCreateTickets(
        review.issues.map((i) => ({
          block: place.block,
          room: place.room.trim(),
          title: i.title.trim(),
          description: i.details.trim(),
          category: i.category,
          urgency: i.urgency,
          originalReport: text,
          language: languageLabel,
        })),
      )

      resetDraft()
      setJustCreated([...new Set(outcomes.filter((outcome) => !outcome.merged).map((outcome) => outcome.ticket.id))])
      setJustMerged([...new Set(outcomes.filter((outcome) => outcome.merged).map((outcome) => outcome.ticket.id))])
      setSelectedId(outcomes[0].ticket.id)
      setScreen('track')
    } catch (error) {
      setSubmitting(false)
      setFormError(error.message || 'Could not save your complaint. Please try again.')
    }
  }

  // ---------- Which screen? ----------

  if (screen === 'voice') {
    return (
      <VoiceScreen
        speech={speech}
        language={language}
        setLanguage={setLanguage}
        onBack={goHome}
        onStart={() => speech.start(languageInfo.code)}
        onStopAndReview={stopAndReview}
        onReview={() => runReview(speech.transcript, 'voice')}
        onWrite={voiceToWrite}
      />
    )
  }

  if (screen === 'write') {
    return (
      <WriteScreen
        text={text}
        setText={setText}
        place={place}
        setPlace={setPlace}
        speechSupported={speech.supported}
        onBack={goHome}
        onSpeak={writeToVoice}
        onReview={() => runReview(text, 'typed')}
      />
    )
  }

  if (screen === 'review') {
    return (
      <StudentReview
        review={review}
        place={place}
        setPlace={setPlace}
        originalText={text}
        ownTickets={tickets}
        formError={formError}
        submitting={submitting}
        onBack={() => setScreen(source === 'voice' ? 'voice' : 'write')}
        onEditText={() => {
          setSource('typed')
          setScreen('write')
        }}
        onUpdateIssue={updateIssue}
        onRemoveIssue={removeIssue}
        onRetry={() => runReview(text, source)}
        onManual={fillManually}
        onSubmit={submit}
      />
    )
  }

  if (screen === 'track') {
    const ticket = tickets.find((t) => t.id === selectedId)
    if (ticket) {
      return (
        <StudentTrack
          key={ticket.id}
          ticket={ticket}
          studentId={student.id}
          justCreated={justCreated}
          justMerged={justMerged}
          onBack={goHome}
          onReopen={onReopen}
        />
      )
    }
  }

  return <StudentHome student={student} tickets={tickets} onVoice={startVoice} onWrite={startWrite} onOpen={openTicket} />
}

export default StudentFlow