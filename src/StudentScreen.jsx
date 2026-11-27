// src/StudentScreen.jsx
import { useState, useRef, useEffect } from 'react'
import { BLOCKS, CATEGORIES, URGENCIES } from './data.js'

// Chrome/Edge use the "webkit" version of the name. Firefox has neither.
const SpeechRecognitionAPI = window.SpeechRecognition || window.webkitSpeechRecognition
const voiceSupported = Boolean(SpeechRecognitionAPI)

const LANGUAGES = [
  { code: 'en-IN', label: 'English (India)' },
  { code: 'hi-IN', label: 'हिन्दी (Hindi)' },
]

// Friendly messages for the error codes the browser can give us.
const VOICE_ERRORS = {
  'not-allowed': 'Microphone access is blocked. Allow the microphone in your browser (lock icon near the address bar) or type instead.',
  'service-not-allowed': 'Microphone access is blocked. Allow the microphone in your browser or type instead.',
  'no-speech': "We didn't hear anything. Tap the mic and try again, or type your complaint.",
  'audio-capture': 'No microphone was found. Please check your device or type instead.',
  network: 'Voice recognition needs an internet connection. Please check your network or type instead.',
}

function StudentScreen({ onSubmit }) {
  const [block, setBlock] = useState(BLOCKS[0])
  const [room, setRoom] = useState('')
  const [issue, setIssue] = useState('')
  const [category, setCategory] = useState('Other')
  const [urgency, setUrgency] = useState('Normal')
  const [language, setLanguage] = useState('en-IN')
  const [listening, setListening] = useState(false)
  const [message, setMessage] = useState(null) // { type: 'success' | 'error' | 'info' | 'warning', text }

  const recognitionRef = useRef(null) // holds the active recognition object
  const baseTextRef = useRef('') // text already in the box when we started listening

  // If the student leaves this screen while listening, stop the microphone.
  useEffect(() => {
    return () => {
      if (recognitionRef.current) recognitionRef.current.abort()
    }
  }, [])

  function startListening() {
    setMessage(null)

    const recognition = new SpeechRecognitionAPI()
    recognition.lang = language
    recognition.interimResults = true // show words as they are spoken
    recognition.continuous = false // stop after the student pauses
    recognition.maxAlternatives = 1

    // Keep whatever was already typed, and add the spoken words after it.
    baseTextRef.current = issue.trim() ? issue.trim() + ' ' : ''

    recognition.onresult = (event) => {
      let spoken = ''
      for (let i = 0; i < event.results.length; i++) {
        spoken += event.results[i][0].transcript
      }
      setIssue(baseTextRef.current + spoken)
    }

    recognition.onerror = (event) => {
      if (event.error === 'aborted') return // we stopped it ourselves
      setMessage({
        type: 'error',
        text: VOICE_ERRORS[event.error] || `Voice recognition error (${event.error}). Please type your complaint instead.`,
      })
    }

    recognition.onend = () => {
      setListening(false)
      recognitionRef.current = null
    }

    try {
      recognition.start()
      recognitionRef.current = recognition
      setListening(true)
    } catch {
      setMessage({ type: 'error', text: 'Could not start the microphone. Please try again or type instead.' })
    }
  }

  function stopListening() {
    if (recognitionRef.current) recognitionRef.current.stop()
  }

  function handleMicClick() {
    if (!voiceSupported) return
    if (listening) stopListening()
    else startListening()
  }

  function handleSubmit(event) {
    event.preventDefault()

    if (!room.trim() || !issue.trim()) {
      setMessage({ type: 'error', text: 'Please enter your room number and describe the problem.' })
      return
    }

    onSubmit({
      block,
      room: room.trim(),
      issue: issue.trim(),
      category,
      urgency,
    })

    // Clear the form for the next complaint.
    setRoom('')
    setIssue('')
    setCategory('Other')
    setUrgency('Normal')
    setMessage({ type: 'success', text: 'Complaint submitted! The warden can now see it.' })
  }

  return (
    <form className="card" onSubmit={handleSubmit}>
      <h2>Report a problem</h2>
      <p className="muted">Speak or type what is broken. You can edit the text before submitting.</p>

      <div className="mic-wrap">
        <button
          type="button"
          className={listening ? 'mic-btn listening' : 'mic-btn'}
          onClick={handleMicClick}
          disabled={!voiceSupported}
          aria-label={listening ? 'Stop listening' : 'Speak your complaint'}
        >
          {listening ? '⏹' : '🎤'}
        </button>
        <p className="muted">
          {!voiceSupported && 'Voice is not supported in this browser. Please type below.'}
          {voiceSupported && listening && 'Listening… tap to stop'}
          {voiceSupported && !listening && 'Tap to speak'}
        </p>

        {voiceSupported && (
          <div style={{ maxWidth: 220, margin: '0 auto' }}>
            <label htmlFor="language">Language</label>
            <select
              id="language"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              disabled={listening}
            >
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.label}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {!voiceSupported && (
        <div className="notice warning">
          Speech recognition works in Chrome or Edge. You can still type your complaint.
        </div>
      )}

      {message && <div className={`notice ${message.type}`}>{message.text}</div>}

      <div className="form-row">
        <div>
          <label htmlFor="block">Hostel block</label>
          <select id="block" value={block} onChange={(e) => setBlock(e.target.value)}>
            {BLOCKS.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="room">Room</label>
          <input
            id="room"
            type="text"
            placeholder="e.g. 204"
            value={room}
            onChange={(e) => setRoom(e.target.value)}
          />
        </div>
      </div>

      <label htmlFor="issue">What is the problem? (you can edit this)</label>
      <textarea
        id="issue"
        placeholder="e.g. The ceiling fan is not working"
        value={issue}
        onChange={(e) => setIssue(e.target.value)}
      />

      <div className="form-row">
        <div>
          <label htmlFor="category">Category</label>
          <select id="category" value={category} onChange={(e) => setCategory(e.target.value)}>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="urgency">Urgency</label>
          <select id="urgency" value={urgency} onChange={(e) => setUrgency(e.target.value)}>
            {URGENCIES.map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </select>
        </div>
      </div>

      <button type="submit" className="btn primary full">
        Submit complaint
      </button>
    </form>
  )
}

export default StudentScreen