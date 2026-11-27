// src/WorkerScreen.jsx
import { useState } from 'react'
import { WORKERS } from './data.js'

function WorkerScreen({ complaints, onMarkFixed }) {
  const [workerId, setWorkerId] = useState(WORKERS[0].id)

  const myJobs = complaints.filter((c) => c.workerId === workerId && c.status === 'Assigned')
  const myFixed = complaints.filter((c) => c.workerId === workerId && c.status === 'Fixed')

  return (
    <div>
      <h2>Worker</h2>

      <label htmlFor="worker">I am</label>
      <select id="worker" value={workerId} onChange={(e) => setWorkerId(e.target.value)}>
        {WORKERS.map((w) => (
          <option key={w.id} value={w.id}>
            {w.name} ({w.skill})
          </option>
        ))}
      </select>

      <h3 style={{ marginTop: 20 }}>My jobs ({myJobs.length})</h3>

      {myJobs.length === 0 && <div className="notice info">No jobs assigned right now. 🎉</div>}

      {myJobs.map((c) => (
        <div className="card" key={c.id}>
          <div className="card-row">
            <h3>
              {c.block}, Room {c.room}
            </h3>
            <span className={`badge ${c.urgency.toLowerCase()}`}>{c.urgency}</span>
          </div>
          <p>{c.issue}</p>
          <div className="badges">
            <span className="badge">{c.category}</span>
            <span className="badge assigned">{c.status}</span>
          </div>
          <button type="button" className="btn primary full" onClick={() => onMarkFixed(c.id)}>
            Mark as fixed
          </button>
        </div>
      ))}

      <p className="muted">Fixed by {WORKERS.find((w) => w.id === workerId).name}: {myFixed.length}</p>
    </div>
  )
}

export default WorkerScreen