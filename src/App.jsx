// src/App.jsx
import { useState, useEffect } from 'react'
import Shell from './Shell.jsx'
import { StatusPill } from './components.jsx'
import {
  HOSTEL_NAME,
  STUDENTS,
  WORKERS,
  WARDEN,
  buildSeedTickets,
  firstName,
  loadTickets,
  locationLabel,
  saveTickets,
  studentById,
  workerById,
} from './data.js'

const NAV = {
  student: [
    { id: 'home', label: 'My complaints', shortLabel: 'My space', icon: 'home' },
    { id: 'report', label: 'Report an issue', shortLabel: 'Report issue', icon: 'mic' },
  ],
  warden: [
    { id: 'queue', label: 'Complaint queue', icon: 'list' },
    { id: 'team', label: 'Maintenance team', icon: 'team' },
  ],
  worker: [{ id: 'jobs', label: 'My jobs', icon: 'list' }],
}

const WORKSPACE_LABEL = {
  student: 'STUDENT WORKSPACE',
  warden: 'WARDEN WORKSPACE',
  worker: 'WORKER WORKSPACE',
}

const HOSTEL_NOTE = {
  student: 'Your space. Your requests.',
  warden: 'All blocks. One clear view.',
  worker: 'Your jobs. Clearly listed.',
}

const BREADCRUMB = {
  student: 'My space / Overview',
  warden: 'Maintenance / Overview',
  worker: 'Maintenance / My jobs',
}

function App() {
  const [role, setRole] = useState('student')
  const [view, setView] = useState(NAV.student[0].id)
  const [studentId, setStudentId] = useState(STUDENTS[0].id)
  const [workerId, setWorkerId] = useState(WORKERS[0].id)
  const [tickets, setTickets] = useState(loadTickets)

  // Save tickets to the browser whenever they change.
  useEffect(() => {
    saveTickets(tickets)
  }, [tickets])

  function changeRole(newRole) {
    setRole(newRole)
    setView(NAV[newRole][0].id)
  }

  function resetDemoData() {
    setTickets(buildSeedTickets())
  }

  // PRIVACY (demo filter): each role only gets the tickets it is allowed to see.
  let visibleTickets = tickets
  if (role === 'student') visibleTickets = tickets.filter((t) => t.studentId === studentId)
  if (role === 'worker') visibleTickets = tickets.filter((t) => t.workerId === workerId)

  // What the Shell needs to show for the current role.
  const student = studentById(studentId)
  const worker = workerById(workerId)
  let profile
  let identity = null
  let mobileMeta

  if (role === 'student') {
    profile = { name: student.name, caption: `Student · ${student.block}-${student.room}` }
    identity = {
      value: studentId,
      onChange: setStudentId,
      options: STUDENTS.map((s) => ({
        value: s.id,
        label: `${s.name} · ${s.block}-${s.room}`,
        mobileLabel: `STUDENT / ${firstName(s.name).toUpperCase()}`,
      })),
    }
    mobileMeta = { right: `${student.block} · ${student.room}` }
  } else if (role === 'worker') {
    profile = { name: worker.name, caption: `${worker.trade} · ${HOSTEL_NAME}` }
    identity = {
      value: workerId,
      onChange: setWorkerId,
      options: WORKERS.map((w) => ({
        value: w.id,
        label: `${w.name} · ${w.trade}`,
        mobileLabel: `WORKER / ${firstName(w.name).toUpperCase()}`,
      })),
    }
    mobileMeta = { right: HOSTEL_NAME.toUpperCase() }
  } else {
    profile = { name: WARDEN.name, caption: 'Warden · All blocks' }
    mobileMeta = { left: `WARDEN / ${firstName(WARDEN.name).toUpperCase()}`, right: 'ALL BLOCKS' }
  }

  return (
    <Shell
      role={role}
      onRoleChange={changeRole}
      nav={NAV[role]}
      view={view}
      onNavigate={setView}
      workspaceLabel={WORKSPACE_LABEL[role]}
      breadcrumb={BREADCRUMB[role]}
      profile={profile}
      identity={identity}
      mobileMeta={mobileMeta}
      hostelNote={HOSTEL_NOTE[role]}
    >
      {/* Temporary preview. The real screens arrive in the next phases. */}
      <p className="eyebrow">PHASE 1 PREVIEW / {role.toUpperCase()}</p>
      <h1 className="page-title">
        {NAV[role].find((n) => n.id === view)?.label}
      </h1>
      <p className="page-sub">
        {visibleTickets.length} ticket{visibleTickets.length === 1 ? '' : 's'} visible to this role.
      </p>

      <div className="preview-list">
        {visibleTickets.map((t) => (
          <div className="card preview-card" key={t.id}>
            <div className="preview-card__row">
              <h3>{t.title}</h3>
              <StatusPill status={t.status} role={role} />
            </div>
            <p className="mono">{`#${t.id}  ·  ${locationLabel(t)}  ·  ${t.category}`}</p>
          </div>
        ))}
      </div>

      <p style={{ marginTop: 24 }}>
        <button type="button" className="btn btn--quiet btn--sm" onClick={resetDemoData}>
          Reset demo data
        </button>
      </p>
    </Shell>
  )
}

export default App