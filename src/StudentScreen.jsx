// src/StudentScreen.jsx
import { useState } from 'react'
import { BLOCKS, CATEGORIES, URGENCIES } from './data.js'

function StudentScreen({ onSubmit }) {
  const [block, setBlock] = useState(BLOCKS[0])
  const [room, setRoom] = useState('')
  const [issue, setIssue] = useState('')
  const [category, setCategory] = useState('Other')
  const [urgency, setUrgency] = useState('Normal')
  const [message, setMessage] = useState(null) // { type: 'success' | 'error' | 'info', text }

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

  function handleMicClick() {
    setMessage({ type: 'info', text: 'Voice input is coming in Phase 2. For now, please type your complaint below.' })
  }

  return (
    <form className="card" onSubmit={handleSubmit}>
      <h2>Report a problem</h2>
      <p className="muted">Tell us what is broken. You can type it below.</p>

      <div className="mic-wrap">
        <button type="button" className="mic-btn" onClick={handleMicClick} aria-label="Speak your complaint">
          🎤
        </button>
        <p className="muted">Tap to speak</p>
      </div>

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

      <label htmlFor="issue">What is the problem?</label>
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