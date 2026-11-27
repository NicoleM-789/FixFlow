// src/WardenScreen.jsx
import { WORKERS } from './data.js'

function formatTime(isoString) {
  return new Date(isoString).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  })
}

function WardenScreen({ complaints }) {
  const openCount = complaints.filter((c) => c.status === 'Open').length
  const assignedCount = complaints.filter((c) => c.status === 'Assigned').length
  const fixedCount = complaints.filter((c) => c.status === 'Fixed').length

  function workerName(workerId) {
    const worker = WORKERS.find((w) => w.id === workerId)
    return worker ? worker.name : 'Unassigned'
  }

  return (
    <div>
      <h2>Warden Dashboard</h2>

      <div className="badges">
        <span className="badge open">{openCount} Open</span>
        <span className="badge assigned">{assignedCount} Assigned</span>
        <span className="badge fixed">{fixedCount} Fixed</span>
      </div>

      {complaints.length === 0 && <p className="muted">No complaints yet.</p>}

      {complaints.map((c) => (
        <div className="card" key={c.id}>
          <div className="card-row">
            <h3>
              {c.block}, Room {c.room}
            </h3>
            <span className={`badge ${c.status.toLowerCase()}`}>{c.status}</span>
          </div>

          <p>{c.issue}</p>

          <div className="badges">
            <span className="badge">{c.category}</span>
            <span className={`badge ${c.urgency.toLowerCase()}`}>{c.urgency}</span>
          </div>

          <p className="muted">
            Assigned to: {workerName(c.workerId)} · Reported {formatTime(c.createdAt)}
          </p>
        </div>
      ))}
    </div>
  )
}

export default WardenScreen