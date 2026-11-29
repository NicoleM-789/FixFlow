// src/WorkerFlow.jsx
import { useState } from 'react'
import './ops.css'
import { Icon } from './icons.jsx'
import { UrgencyPill } from './components.jsx'
import WorkerJob from './WorkerJob.jsx'
import { STATUS, formatWhen, locationLabel, statusLabel } from './data.js'

function pad2(n) {
  return String(n).padStart(2, '0')
}

function agoLabel(iso) {
  if (!iso) return ''
  const date = new Date(iso)
  const minutes = Math.round((Date.now() - date.getTime()) / 60000)
  if (minutes >= 0 && minutes < 60) return `${Math.max(minutes, 1)} min ago`
  if (date.toDateString() === new Date().toDateString()) return formatWhen(iso).replace('Today, ', '')
  if (date.toDateString() === new Date(Date.now() - 86400000).toDateString()) return 'Yesterday'
  return formatWhen(iso)
}

// Urgent first, then the most recently assigned.
function byPriority(a, b) {
  const ua = a.urgency === 'Urgent' ? 0 : 1
  const ub = b.urgency === 'Urgent' ? 0 : 1
  if (ua !== ub) return ua - ub
  return new Date(b.assignedAt || b.createdAt) - new Date(a.assignedAt || a.createdAt)
}

function WorkerFlow({ worker, tickets, view, onStart, onResolve }) {
  const [screen, setScreen] = useState('list') // 'list', 'details' or 'complete'
  const [selectedId, setSelectedId] = useState(null)
  const [justDone, setJustDone] = useState(null) // { id, at }

  const active = tickets.filter((t) => t.status !== STATUS.RESOLVED).sort(byPriority)
  const done = tickets
    .filter((t) => t.status === STATUS.RESOLVED)
    .sort((a, b) => new Date(b.resolvedAt || 0) - new Date(a.resolvedAt || 0))
  const selected = tickets.find((t) => t.id === selectedId)
  const urgentCount = active.filter((t) => t.urgency === 'Urgent').length

  async function handleResolve(id, note) {
    const saved = await onResolve(id, note)
    if (!saved) return false

    setJustDone({ id, at: new Date() })
    setScreen('list')
    return true
  }

  if ((screen === 'details' || screen === 'complete') && selected && selected.status !== STATUS.RESOLVED) {
    return (
      <WorkerJob
        key={`${selected.id}-${screen}`}
        ticket={selected}
        mode={screen}
        onBack={() => setScreen(screen === 'complete' ? 'details' : 'list')}
        onStart={onStart}
        onGoComplete={() => setScreen('complete')}
        onResolve={handleResolve}
      />
    )
  }

  // ---------- Completed jobs ----------
  if (view === 'completed') {
    return (
      <div className="flow">
        <p className="eyebrow">YOUR COMPLETED WORK</p>
        <h1 className="page-title">Completed jobs.</h1>
        <p className="page-sub">{done.length} repair{done.length === 1 ? '' : 's'} finished by {worker.name}.</p>

        {done.length === 0 && <div className="notice">Nothing completed yet.</div>}
        <div className="job-list">
          {done.map((t) => (
            <div className="card" style={{ padding: 16 }} key={t.id}>
              <div className="job-card__top">
                <span className="job-card__room">
                  {t.block} / {t.room}
                </span>
                <span className="pill pill--resolved">Resolved</span>
              </div>
              <p className="job-card__title">{t.title}</p>
              <p className="job-card__meta">{formatWhen(t.resolvedAt, true)}</p>
              {t.resolutionNote && <p className="job-note">“{t.resolutionNote}”</p>}
            </div>
          ))}
        </div>
      </div>
    )
  }

  // ---------- My jobs ----------
  const doneTicket = justDone ? tickets.find((t) => t.id === justDone.id) : null
  const eyebrow = justDone
    ? `COMPLETION SAVED · ${justDone.at.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true }).toUpperCase()}`
    : new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' }).toUpperCase()

  return (
    <div className="flow">
      <p className="eyebrow">{eyebrow}</p>
      <h1 className="page-title">{justDone ? 'Another repair. Done.' : 'Let’s get things fixed.'}</h1>

      <div className="job-hero">
        <div>
          <strong>{pad2(active.length)}</strong>
          <span className="mono">YOUR ACTIVE JOBS</span>
        </div>
        {urgentCount > 0 && <span className="pill pill--urgent">{urgentCount} urgent</span>}
      </div>

      <div className="section-row">
        <h2>Assigned to you</h2>
        <span className="muted">Priority first ↓</span>
      </div>

      {active.length === 0 && (
        <div className="notice" style={{ marginTop: 16 }}>
          No jobs assigned right now. New jobs from the warden appear here.
        </div>
      )}

      <div className="job-list">
        {active.map((t) => (
          <button
            key={t.id}
            type="button"
            className={t.urgency === 'Urgent' ? 'job-card is-urgent' : 'job-card'}
            onClick={() => {
              setSelectedId(t.id)
              setScreen('details')
            }}
          >
            <span className="job-card__top">
              <span className="job-card__room">
                {t.block} / {t.room}
              </span>
              <UrgencyPill urgency={t.urgency} />
            </span>
            <span className="job-card__title">{t.title}</span>
            <span className="job-card__meta">
              {statusLabel(t.status, 'worker')} · {agoLabel(t.assignedAt || t.createdAt)}
            </span>
            <Icon name="chevron-right" size={18} className="job-card__chev" />
          </button>
        ))}
      </div>

      <p className="hint" style={{ marginTop: 18 }}>
        Only jobs assigned to {worker.name} are shown.
      </p>

      {doneTicket && (
        <>
          <h2 className="section-title">Just completed</h2>
          <div className="done-card">
            <div className="done-card__top">
              <span className="done-card__room">{locationLabel(doneTicket).replace('-', ' / ')}</span>
              <span className="pill pill--lime">Resolved</span>
            </div>
            <p>{doneTicket.title}</p>
          </div>
        </>
      )}
    </div>
  )
}

export default WorkerFlow