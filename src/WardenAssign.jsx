// src/WardenAssign.jsx
import { useState } from 'react'
import { Icon } from './icons.jsx'
import { StatusPill, UrgencyPill } from './components.jsx'
import {
  STATUS,
  WORKERS,
  activeJobsFor,
  formatWhen,
  locationLabel,
  studentById,
  workerById,
} from './data.js'
import Mic from './Mic.jsx'
// Find other unresolved jobs in the same room and category.
function matchWorker(text, ranked) {
  const t = text.toLowerCase()
  const byName = ranked.find((w) => t.includes(w.name.split(' ')[0].toLowerCase()))
  if (byName) return byName
  const words = t.split(/\W+/).filter((x) => x.length >= 4)
  return ranked.find((w) =>
    [w.trade, w.category].some((s) => s && words.some((x) => x.slice(0, 5) === s.toLowerCase().slice(0, 5))),
  )
}
export function findSimilar(ticket, tickets) {
  if (ticket.status === STATUS.RESOLVED) return []
  return tickets.filter(
    (t) =>
      t.id !== ticket.id &&
      t.status !== STATUS.RESOLVED &&
      t.block === ticket.block &&
      t.room.trim().toLowerCase() === ticket.room.trim().toLowerCase() &&
      t.category === ticket.category,
  )
}

function WardenAssign({ ticket, tickets, onBack, onAssign }) {
  const resolved = ticket.status === STATUS.RESOLVED
  const student = studentById(ticket.studentId)
  const current = workerById(ticket.workerId)
  const similar = findSimilar(ticket, tickets)

  // Workers with the matching trade first, then the least busy.
  const ranked = [...WORKERS].sort((a, b) => {
    const aMatch = a.category === ticket.category ? 0 : 1
    const bMatch = b.category === ticket.category ? 0 : 1
    if (aMatch !== bMatch) return aMatch - bMatch
    return activeJobsFor(a.id, tickets) - activeJobsFor(b.id, tickets)
  })

  const [selected, setSelected] = useState(() => {
    if (ticket.workerId) return ticket.workerId
    return ranked[0] && ranked[0].category === ticket.category ? ranked[0].id : null
  })
  const [heard, setHeard] = useState('')
  let heading = 'Assign the right hands.'
  let sub = `Choose a worker for #${ticket.id}. They’ll see the room, issue and urgency.`
  if (ticket.status === STATUS.REOPENED) {
    heading = 'Reopened. Assign again.'
    sub = `The student says #${ticket.id} is not fixed. Choose who should take another look.`
  } else if (ticket.status === STATUS.ASSIGNED || ticket.status === STATUS.IN_PROGRESS) {
    heading = 'Complaint details.'
    sub = `#${ticket.id} is with ${current ? current.name : 'a worker'}. You can reassign it if needed.`
  } else if (resolved) {
    heading = 'Resolved complaint.'
    sub = 'The repair notes are shared with the student.'
  }

  const selectedWorker = workerById(selected)
  let buttonLabel = 'Choose a worker'
  if (selectedWorker) buttonLabel = `${ticket.workerId ? 'Reassign to' : 'Assign to'} ${selectedWorker.name}`

  return (
    <div>
      <button type="button" className="back-link" onClick={onBack}>
        <Icon name="chevron-left" size={16} />
        Back to all complaints
      </button>

      <h1 className="page-title">{heading}</h1>
      <p className="page-sub">{sub}</p>

      {similar.length > 0 && (
        <div className="notice notice--warn" role="alert">
          Possible duplicate: {similar.length} other open {ticket.category} job
          {similar.length > 1 ? 's' : ''} for this room ({similar.map((t) => `#${t.id}`).join(', ')}).
        </div>
      )}
      {ticket.reportCount > 1 && (
        <div className="notice" role="status">
          This job combines {ticket.reportCount} reports for the same room and category.
        </div>
      )}

      <div className="assign-grid">
        <section className="card assign-card">
          <p className="mono">REQUEST / #{ticket.id}</p>
          <h2 className="assign-title">{ticket.title}</h2>
          <div className="pill-row">
            <StatusPill status={ticket.status} role="warden" />
            <UrgencyPill urgency={ticket.urgency} />
          </div>

          <hr />
          <p className="mono">LOCATION</p>
          <p className="assign-val">{locationLabel(ticket)}</p>
          <p className="mono">CATEGORY</p>
          <p className="assign-val">{ticket.category}</p>
          <p className="mono">REPORTED BY</p>
          <p className="assign-val">
            {student ? student.name : 'Student'} · {formatWhen(ticket.createdAt, true)}
          </p>
          {ticket.description && (
            <>
              <p className="mono">DETAILS</p>
              <p className="assign-val">{ticket.description}</p>
            </>
          )}
          {ticket.reports?.length > 1 && (
            <>
              <hr />
              <p className="mono">REPORTS ON THIS JOB · {ticket.reports.length}</p>
              {ticket.reports.map((report) => {
                const reporter = studentById(report.studentId)
                return (
                  <div className="assign-report" key={report.id}>
                    <strong>{report.title}</strong>
                    <p className="muted">
                      Reported by {reporter ? reporter.name : 'student'} · {formatWhen(report.reportedAt, true)}
                    </p>
                    {report.description && <p className="assign-val">{report.description}</p>}
                    {report.originalReport && <p className="assign-quote">“{report.originalReport}”</p>}
                  </div>
                )
              })}
            </>
          )}
          {ticket.status === STATUS.REOPENED && ticket.reopenNote && (
            <>
              <p className="mono">STUDENT NOTE (REOPENED)</p>
              <p className="assign-val">{ticket.reopenNote}</p>
            </>
          )}

          {ticket.originalReport && (
            <>
              <hr />
              <p className="mono">ORIGINAL REPORT · {(ticket.language || 'typed').toUpperCase()}</p>
              <p className="assign-quote">“{ticket.originalReport}”</p>
            </>
          )}
        </section>

        {!resolved && (
          <section className="card assign-card">
            <div className="assign-head">
              <h2>Choose a worker</h2>
              <span className="pill">{ticket.category.toUpperCase()}</span>
              
            </div>
            <p className="muted" style={{ marginTop: 10 }}>
              {ticket.category} specialists are listed first.
              <Mic
                label="Say a name or trade"
                onText={(t) => {
                  const w = matchWorker(t, ranked)
                  if (w) setSelected(w.id)
                  setHeard(w ? `Heard “${t}” → ${w.name}. Tap Assign to confirm.` : `Heard “${t}”. No matching worker.`)
                }}
              />
              {heard && <p className="hint" role="status">{heard}</p>}
            </p>

            <div className="workers">
              {ranked.map((w) => {
                const isSelected = w.id === selected
                const match = w.category === ticket.category
                const best = match && w.id === ranked[0].id
                const jobs = activeJobsFor(w.id, tickets)
                let foot = 'Different trade'
                if (match) foot = best ? 'Available · Best match' : 'Available'
                if (w.id === ticket.workerId) foot = 'Currently assigned'

                return (
                  <button
                    key={w.id}
                    type="button"
                    className={isSelected ? 'worker-opt is-selected' : 'worker-opt'}
                    aria-pressed={isSelected}
                    onClick={() => setSelected(w.id)}
                  >
                    <span className="radio">{isSelected && <Icon name="check" size={14} />}</span>
                    <span>
                      <span className="worker-name">{w.name}</span>
                      <span className="worker-sub">
                        {w.trade} · {jobs} active job{jobs === 1 ? '' : 's'}
                      </span>
                      <span className={best ? 'worker-foot is-good' : 'worker-foot'}>{foot}</span>
                    </span>
                    <span className={isSelected ? 'pill pill--dark' : 'pill'}>{isSelected ? 'Selected' : 'Select'}</span>
                  </button>
                )
              })}
            </div>

            <div className="assign-note">
              Only the assigned worker gets this job.
              <span>The student will see the worker’s name and status updates.</span>
            </div>
          </section>
        )}

        {resolved && (
          <section className="card assign-card">
            <h2>Repair notes</h2>
            <p className="assign-quote">
              {ticket.resolutionNote ? `“${ticket.resolutionNote}”` : 'No repair notes were added.'}
            </p>
            <p className="muted" style={{ marginTop: 12 }}>
              {current ? `${current.name} · ${current.trade}` : ''}
              {ticket.resolvedAt ? ` · Resolved ${formatWhen(ticket.resolvedAt, true)}` : ''}
            </p>
          </section>
        )}
      </div>

      <div className="assign-actions">
        <button type="button" className="btn btn--ghost" onClick={onBack}>
          {resolved ? 'Back to all complaints' : 'Cancel'}
        </button>
        {!resolved && (
          <button
            type="button"
            className="btn"
            disabled={!selected || selected === ticket.workerId}
            onClick={() => onAssign(ticket.id, selected)}
          >
            {buttonLabel}
            <Icon name="arrow-right" size={18} />
          </button>
        )}
      </div>
    </div>
  )
}

export default WardenAssign