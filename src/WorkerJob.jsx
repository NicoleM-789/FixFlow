// src/WorkerJob.jsx
import { useState } from 'react'
import { Icon } from './icons.jsx'
import { BackHeader } from './StudentCompose.jsx'
import { UrgencyPill } from './components.jsx'
import { HOSTEL_NAME, STATUS, WARDEN, firstName, formatWhen, locationLabel, studentById } from './data.js'
import Mic from './Mic.jsx'
function WorkerJob({ ticket, mode, onBack, onStart, onGoComplete, onResolve }) {
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const student = studentById(ticket.studentId)
  const inProgress = ticket.status === STATUS.IN_PROGRESS
  const NOTE_CHIPS = ['Fixed and tested', 'Replaced faulty part', 'Cleaned and checked', 'Tightened and adjusted']

  async function submitResolve() {
    if (!note.trim()) {
      setError('Please add a short note about what you fixed.')
      return
    }

    setError('')
    setSaving(true)
    try {
      const saved = await onResolve(ticket.id, note.trim())
      if (!saved) setError('Could not save the completion. Please try again.')
    } catch (resolveError) {
      setError(resolveError.message || 'Could not save the completion. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  // ---------- Complete the job ----------
  if (mode === 'complete') {
    return (
      <div className="flow">
        <BackHeader title="Update job" onBack={onBack} />
        <p className="mono">{`#${ticket.id}  /  ${locationLabel(ticket)}`}</p>
        <h2 className="job-title">{ticket.title}</h2>
        <div className="job-status-row">
          <span className="pill pill--progress">In progress</span>
          <span className="muted">Started {formatWhen(ticket.startedAt, true)}</span>
        </div>

        <p className="eyebrow" style={{ marginTop: 26 }}>
          UPDATE STATUS
        </p>
        <div className="status-choice">
          <span className="tile">
            <Icon name="check" size={20} />
          </span>
          <div>
            <strong>Resolved</strong>
            <span className="sub">Repair finished and tested</span>
          </div>
        </div>

        <h3 className="section-title">What did you fix?</h3>
        <p className="hint">Add a short note so the student knows what changed.</p>
        <div className="chips">
          {NOTE_CHIPS.map((c) => (
            <button
              key={c}
              type="button"
              className="chip"
              onClick={() => {
                setNote(c)
                setError('')
              }}
            >
              {c}
            </button>
          ))}
        </div>
        <textarea
          className="input note-box"
          aria-label="What did you fix?"
          value={note}
          maxLength={300}
          placeholder="e.g. Replaced the worn washer and tightened the tap."
          onChange={(e) => {
            setNote(e.target.value)
            setError('')
          }}
        />
        <Mic
          label="Dictate note"
          onText={(t) => {
            setNote((n) => (n ? `${n} ${t}` : t).slice(0, 300))
            setError('')
          }}
        />
        <p className="counter mono">{note.length} / 300</p>

        <div className="notice">Your note is shown to the student and the warden.</div>
        {error && <div className="notice notice--error">{error}</div>}

        <div className="action-bar">
          <button type="button" className="btn btn--block" disabled={saving} onClick={submitResolve}>
            {saving ? 'Saving…' : 'Mark as resolved'}
            <Icon name="check" size={18} />
          </button>
          <p className="action-bar__foot">FixFlow · {HOSTEL_NAME}</p>
        </div>
      </div>
    )
  }

  // ---------- Job details ----------
  return (
    <div className="flow">
      <BackHeader title="Job details" onBack={onBack} />
      <p className="mono">{`#${ticket.id}  /  ${ticket.category.toUpperCase()}`}</p>

      <div className="goto-card">
        <p className="mono">GO TO</p>
        <strong>
          {ticket.block} / {ticket.room}
        </strong>
        <span>{HOSTEL_NAME}</span>
      </div>

      <div className="pill-row" style={{ marginTop: 16 }}>
        <span className={inProgress ? 'pill pill--progress' : 'pill'}>{inProgress ? 'In progress' : 'Assigned to you'}</span>
        <UrgencyPill urgency={ticket.urgency} />
      </div>

      <h2 className="job-title">{ticket.title}</h2>
      {ticket.description && <p className="job-desc">{ticket.description}</p>}

      {ticket.status === STATUS.REOPENED && (
        <div className="notice notice--warn">
          The student says this was not fixed.{ticket.reopenNote ? ` Their note: “${ticket.reopenNote}”` : ''}
        </div>
      )}

      {ticket.originalReport && (
        <div className="card words-card">
          <p className="mono">{`STUDENT’S WORDS · ${(ticket.language || 'typed').toUpperCase()}`}</p>
          <p>“{ticket.originalReport}”</p>
        </div>
      )}

      <div className="job-block">
        <p className="eyebrow">ASSIGNMENT</p>
        <strong>Assigned by {WARDEN.name}</strong>
        <p className="muted">
          {formatWhen(ticket.assignedAt, true)} · Reported by {student ? firstName(student.name) : 'student'},{' '}
          {locationLabel(ticket)}
        </p>
      </div>

      <div className="notice" style={{ marginTop: 22 }}>
        {inProgress ? 'Repair in progress. Mark it resolved when you are done.' : 'At the room? Start the repair to update everyone.'}
      </div>

      <div className="action-bar">
        {inProgress ? (
          <button type="button" className="btn btn--block" onClick={onGoComplete}>
            Complete repair
            <Icon name="arrow-right" size={18} />
          </button>
        ) : (
          <button type="button" className="btn btn--block" onClick={() => onStart(ticket.id)}>
            Start repair
            <Icon name="arrow-right" size={18} />
          </button>
        )}
        <p className="action-bar__foot">FixFlow · {HOSTEL_NAME}</p>
      </div>
    </div>
  )
}

export default WorkerJob