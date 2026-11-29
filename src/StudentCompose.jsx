// src/StudentCompose.jsx
import { Icon } from './icons.jsx'
import { BLOCKS, HOSTEL_NAME } from './data.js'
import { LANGUAGES, formatTimer } from './useSpeech.js'

// Decorative bar heights. These do NOT follow your voice: the browser does not expose audio levels.
const WAVE = [14, 24, 38, 28, 52, 42, 68, 50, 72, 56, 84, 50, 66, 34, 56, 26, 40, 22, 32, 18, 12]

export function BackHeader({ title, onBack }) {
  return (
    <div className="flow-head">
      <button type="button" className="icon-btn" onClick={onBack} aria-label="Back">
        <Icon name="chevron-left" size={24} />
      </button>
      <h1 className="flow-title">{title}</h1>
    </div>
  )
}

export function VoiceScreen({ speech, language, setLanguage, onBack, onStart, onStopAndReview, onReview, onWrite }) {
  const { supported, listening, transcript, error, seconds } = speech
  const hasText = transcript.trim().length > 0

  return (
    <div className="flow">
      <BackHeader title="New complaint" onBack={onBack} />
      <p className="eyebrow">01 / SPEAK</p>

      <div className="seg" role="group" aria-label="Language">
        {LANGUAGES.map((l) => (
          <button
            key={l.id}
            type="button"
            className={l.id === language ? 'is-active' : ''}
            aria-pressed={l.id === language}
            disabled={listening}
            onClick={() => setLanguage(l.id)}
          >
            {l.label}
          </button>
        ))}
      </div>
      {language === 'hinglish' && (
        <p className="hint">Hinglish is recognised as English (India), so some spellings may look off. You can edit everything next.</p>
      )}

      {!supported ? (
        <div className="notice notice--error">
          Voice input isn’t supported in this browser. Please use Chrome or Edge, or write your complaint instead.
        </div>
      ) : (
        <div className="listen-card">
          <span className="listen-chip">
            {listening && <span className="listen-dot" />}
            {listening ? 'LISTENING' : 'READY'}
          </span>
          <div className={listening ? 'wave is-live' : 'wave'} aria-hidden="true">
            {WAVE.map((height, i) => (
              <span key={i} style={{ height, animationDelay: `${(i % 7) * 0.08}s` }} />
            ))}
          </div>
          <p className="timer">{formatTimer(seconds)}</p>
          <p className="listen-hint">
            {listening ? 'Speak naturally. Tap stop when done.' : 'Tap the button below, then describe the problem.'}
          </p>
        </div>
      )}

      {error && <div className="notice notice--error">{error}</div>}

      <p className="eyebrow transcript-label">LIVE TRANSCRIPT</p>
      {hasText ? (
        <p className="transcript">“{transcript}”</p>
      ) : (
        <p className="transcript transcript--empty">Your words will appear here as you speak.</p>
      )}
      <p className="hint">You can check and edit everything next.</p>
      <button type="button" className="text-link" onClick={onWrite}>
        Can’t use the mic? Write instead
      </button>

      <div className="action-bar">
        {!supported && (
          <button type="button" className="btn btn--block" onClick={onWrite}>
            <Icon name="edit" size={20} />
            Write a complaint
          </button>
        )}
        {supported && listening && (
          <button type="button" className="btn btn--block" onClick={onStopAndReview}>
            <Icon name="stop" size={20} />
            Stop &amp; review
          </button>
        )}
        {supported && !listening && hasText && (
          <>
            <button type="button" className="btn btn--block" onClick={onReview}>
              Review complaint
              <Icon name="arrow-right" size={18} />
            </button>
            <button type="button" className="btn btn--ghost btn--block" onClick={onStart}>
              <Icon name="mic" size={20} />
              Keep speaking
            </button>
          </>
        )}
        {supported && !listening && !hasText && (
          <button type="button" className="btn btn--block" onClick={onStart}>
            <Icon name="mic" size={22} />
            Start listening
          </button>
        )}
        <p className="action-bar__foot">FixFlow · {HOSTEL_NAME}</p>
      </div>
    </div>
  )
}

export function WriteScreen({ text, setText, place, setPlace, speechSupported, onBack, onSpeak, onReview }) {
  const canReview = text.trim().length > 0

  return (
    <div className="flow">
      <BackHeader title="Write a complaint" onBack={onBack} />
      <p className="eyebrow">01 / DESCRIBE THE ISSUE</p>

      <h2 className="write-heading">What’s not working?</h2>
      <p className="hint">Hindi, English or Hinglish. All work here.</p>

      <textarea
        className="input write-box"
        aria-label="Describe the issue"
        value={text}
        maxLength={500}
        placeholder="e.g. Room 204 mein bathroom ka tap leak ho raha hai"
        onChange={(e) => setText(e.target.value)}
      />
      <p className="counter mono">{text.length} / 500</p>

      <p className="eyebrow where-label">WHERE IS THE PROBLEM?</p>
      <div className="two-col">
        <div>
          <label className="small-label" htmlFor="w-block">
            Block
          </label>
          <div className="field-wrap">
            <select
              id="w-block"
              className="input select-input"
              value={place.block}
              onChange={(e) => setPlace({ ...place, block: e.target.value })}
            >
              {BLOCKS.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
            <Icon name="edit" size={16} className="field-edit" />
          </div>
        </div>
        <div>
          <label className="small-label" htmlFor="w-room">
            Room
          </label>
          <div className="field-wrap">
            <input
              id="w-room"
              className="input"
              value={place.room}
              onChange={(e) => setPlace({ ...place, room: e.target.value })}
            />
            <Icon name="edit" size={16} className="field-edit" />
          </div>
        </div>
      </div>

      <div className="info-box">
        <strong>I’ll organise the details for you.</strong>
        <span>Check the category and urgency before sending.</span>
      </div>

      {speechSupported && (
        <button type="button" className="text-link" style={{ marginTop: 14 }} onClick={onSpeak}>
          <Icon name="mic" size={18} />
          Speak instead
        </button>
      )}

      <div className="action-bar">
        <button type="button" className="btn btn--block" disabled={!canReview} onClick={onReview}>
          Review complaint
          <Icon name="arrow-right" size={18} />
        </button>
        <p className="action-bar__foot">FixFlow · {HOSTEL_NAME}</p>
      </div>
    </div>
  )
}