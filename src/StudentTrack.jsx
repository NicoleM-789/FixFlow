// src/StudentTrack.jsx
import { useState } from 'react'
import { Icon } from './icons.jsx'
import { StatusPill, UrgencyPill } from './components.jsx'
import { HOSTEL_NAME, STATUS, firstName, formatWhen, locationLabel, workerById } from './data.js'

function bannerText(ticket, worker, createdNow, createdCount, mergedNow) {
  if (mergedNow) {
    return {
      title: 'Report added to an open job',
      sub: `Your warden and the assigned worker can see your report on #${ticket.id}.`,
    }
  }
  if (createdNow && ticket.status === STATUS.RECEIVED) {
    return {
      title: createdCount > 1 ? `${createdCount} complaints submitted` : 'Complaint submitted',
      sub: 'Your warden can now see your request.',
    }
  }
  const name = worker ? firstName(worker.name) : 'A worker'
  switch (ticket.status) {
    case STATUS.ASSIGNED:
      return { title: `${name} is on the way`, sub: `Assigned ${formatWhen(ticket.assignedAt)}.` }
    case STATUS.IN_PROGRESS:
      return { title: `${name} is working on it`, sub: `Repair started ${formatWhen(ticket.startedAt)}.` }
    case STATUS.REOPENED:
      return { title: 'Complaint reopened', sub: 'Your warden will take another look.' }
    default:
      return { title: 'Waiting for a worker', sub: 'Your warden has your request and will assign someone.' }
  }
}

function StudentTrack({ ticket, studentId, justCreated, justMerged, onBack, onReopen }) {
  const [asking, setAsking] = useState(false)
  const [note, setNote] = useState('')

  const worker = workerById(ticket.workerId)
  const resolved = ticket.status === STATUS.RESOLVED
  const createdNow = justCreated.includes(ticket.id)
  const mergedNow = justMerged.includes(ticket.id) ||
    ticket.reports.some((report) => report.studentId === studentId && report.merged)
  const others = justCreated.filter((id) => id !== ticket.id)

  const reopenUi = resolved && (
    <div className="reopen-box">
      {!asking ? (
        <button type="button" className="btn btn--ghost btn--block" onClick={() => setAsking(true)}>
          Not fixed? Reopen this complaint
        </button>
      ) : (
        <>
          <label className="field-label" htmlFor="reopen-note">
            What is still wrong?
          </label>
          <textarea
            id="reopen-note"
            className="input"
            value={note}
            placeholder="e.g. The tap is still dripping"
            onChange={(e) => setNote(e.target.value)}
          />
          <div className="reopen-actions">
            <button type="button" className="btn btn--dark" onClick={() => onReopen(ticket.id, note.trim())}>
              Reopen complaint
            </button>
            <button type="button" className="btn btn--quiet" onClick={() => setAsking(false)}>
              Cancel
            </button>
          </div>
        </>
      )}
    </div>
  )

  // ---------- Resolved layout ----------
  if (resolved) {
    const journey = [
      { label: 'Reported', when: ticket.createdAt },
      { label: worker ? `Assigned to ${firstName(worker.name)}` : 'Assigned', when: ticket.assignedAt },
      { label: 'Repair started', when: ticket.startedAt },
      { label: 'Resolved', when: ticket.resolvedAt },
    ]
    return (
      <div className="flow">
        <p className="mono track-id">{`#${ticket.id}  /  YOUR COMPLAINT`}</p>
        <div className="resolved-card">
          <span className="tile">
            <Icon name="check" size={22} />
          </span>
          <h2>Back in working order.</h2>
          <p>{`${ticket.title} · ${locationLabel(ticket)}`}</p>
          <span className="pill pill--lime">Resolved</span>
        </div>

        <p className="eyebrow" style={{ marginTop: 26 }}>
          REPAIR NOTES
        </p>
        <p className="quote">{ticket.resolutionNote ? `“${ticket.resolutionNote}”` : 'No repair notes were added.'}</p>
        {worker && (
          <p className="muted" style={{ marginTop: 8 }}>
            {worker.name} · {worker.trade}
          </p>
        )}

        <hr className="rule" />
        <p className="eyebrow">THE REPAIR JOURNEY</p>
        <ul className="journey">
          {journey.map((step) => (
            <li key={step.label}>
              <Icon name="check" size={16} />
              <span>{step.label}</span>
              <span>{formatWhen(step.when, true)}</span>
            </li>
          ))}
        </ul>

        {reopenUi}

        <div className="action-bar">
          <button type="button" className="btn btn--block" onClick={onBack}>
            Back to my complaints
          </button>
          <p className="action-bar__foot">FixFlow · {HOSTEL_NAME}</p>
        </div>
      </div>
    )
  }

  // ---------- In-progress layout ----------
  const banner = bannerText(ticket, worker, createdNow, justCreated.length, mergedNow)
  const hasWorker = Boolean(ticket.workerId)
  const started = ticket.status === STATUS.IN_PROGRESS

  const steps = [
    {
      title: 'Received by warden',
      done: true,
      sub: `${formatWhen(ticket.createdAt, true)} · Request created`,
    },
    {
      title: 'Worker assigned',
      done: hasWorker,
      sub: hasWorker
        ? `${worker ? worker.name : 'Worker'} · ${formatWhen(ticket.assignedAt, true)}`
        : 'Your warden will assign the right person.',
    },
    {
      title: 'Repair in progress',
      done: started,
      sub: started ? `Started ${formatWhen(ticket.startedAt, true)}` : 'Your worker will update the status here.',
    },
    { title: 'Resolved', done: false, sub: 'You’ll see the repair notes here.' },
  ]

  return (
    <div className="flow">
      <div className="status-banner" role="status">
        <span className="tile">
          <Icon name="check" size={20} />
        </span>
        <div>
          <h2>{banner.title}</h2>
          <p>{banner.sub}</p>
        </div>
      </div>

      <p className="mono track-id">{`#${ticket.id}  /  ${formatWhen(ticket.createdAt, true).toUpperCase()}`}</p>
      <h1 className="track-title">{ticket.title}</h1>
      <div className="pill-row">
        <StatusPill status={ticket.status} role="student" />
        <UrgencyPill urgency={ticket.urgency} />
      </div>

      {others.length > 0 && <p className="hint">Also created: {others.map((id) => `#${id}`).join(', ')}. Find them in My complaints.</p>}
      {ticket.status === STATUS.REOPENED && ticket.reopenNote && (
        <p className="hint">Your note: “{ticket.reopenNote}”</p>
      )}

      <div className="card detail-card">
        <div>
          <p className="mono">BLOCK / ROOM</p>
          <strong>
            {ticket.block} / {ticket.room}
          </strong>
        </div>
        <div>
          <p className="mono">CATEGORY</p>
          <strong className="plain">{ticket.category}</strong>
        </div>
      </div>

      {ticket.reportCount > 1 && (
        <div className="notice" role="status">
          This is a shared repair job with {ticket.reportCount} reports.
          {mergedNow ? ' Your report has been added to the existing job.' : ''}
        </div>
      )}

      <h2 className="section-title">What happens next</h2>
      <ol className="timeline">
        {steps.map((step, index) => (
          <li key={step.title} className={step.done ? '' : 'is-pending'}>
            <span className={step.done ? 'tl-dot is-done' : 'tl-dot'}>
              {step.done ? <Icon name="check" size={18} /> : index + 1}
            </span>
            <div>
              <p className="tl-title">{step.title}</p>
              <p className="tl-sub">{step.sub}</p>
            </div>
          </li>
        ))}
      </ol>

      <div className="action-bar">
        <button type="button" className="btn btn--ghost btn--block" onClick={onBack}>
          Back to my complaints
        </button>
        <p className="action-bar__foot">FixFlow · {HOSTEL_NAME}</p>
      </div>
    </div>
  )
}

export default StudentTrack