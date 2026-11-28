// src/App.jsx
import { useState, useEffect } from 'react'
import Shell from './Shell.jsx'
import StudentFlow from './StudentFlow.jsx'
import WardenFlow from './WardenFlow.jsx'
import WorkerFlow from './WorkerFlow.jsx'
import {
  HOSTEL_NAME,
  STATUS,
  STUDENTS,
  WORKERS,
  WARDEN,
  buildSeedTickets,
  firstName,
  loadTickets,
  nextTicketId,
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
    { id: 'queue', label: 'Complaint queue', shortLabel: 'All complaints', icon: 'list' },
    { id: 'team', label: 'Maintenance team', shortLabel: 'Team', icon: 'team' },
  ],
  worker: [
    { id: 'jobs', label: 'My jobs', icon: 'list' },
    { id: 'completed', label: 'Completed', icon: 'check' },
  ],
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
  const [view, setView] = useState('queue') // used by warden and worker
  const [studentScreen, setStudentScreen] = useState('home') // used by student
  const [studentId, setStudentId] = useState(STUDENTS[0].id)
  const [workerId, setWorkerId] = useState(WORKERS[0].id)
  const [tickets, setTickets] = useState(loadTickets)

  // Save tickets to the browser whenever they change.
  useEffect(() => {
    saveTickets(tickets)
  }, [tickets])

  function changeRole(newRole) {
    setRole(newRole)
    if (newRole === 'student') setStudentScreen('home')
    else setView(NAV[newRole][0].id)
  }

  function changeStudent(id) {
    setStudentId(id)
    setStudentScreen('home')
  }

  function navigate(id) {
    if (role === 'student') setStudentScreen(id === 'home' ? 'home' : 'voice')
    else setView(id)
  }

  function resetDemoData() {
    setTickets(buildSeedTickets())
    setStudentScreen('home')
  }

  function updateTicket(id, changes) {
    const now = new Date().toISOString()
    setTickets((previous) => previous.map((t) => (t.id === id ? { ...t, ...changes, updatedAt: now } : t)))
  }

  // ---------- Student actions ----------

  // A student confirms a report: one ticket per issue. Returns the new tickets.
  function createTickets(drafts) {
    const now = new Date().toISOString()
    let working = tickets
    const created = []
    for (const draft of drafts) {
      const ticket = {
        id: nextTicketId(working),
        studentId,
        block: draft.block,
        room: draft.room,
        title: draft.title,
        description: draft.description,
        category: draft.category,
        urgency: draft.urgency,
        originalReport: draft.originalReport,
        language: draft.language,
        status: STATUS.RECEIVED,
        workerId: null,
        assignedAt: null,
        startedAt: null,
        resolvedAt: null,
        resolutionNote: '',
        createdAt: now,
        updatedAt: now,
      }
      created.push(ticket)
      working = [ticket, ...working]
    }
    setTickets(working)
    return created
  }

  // A student says a "resolved" complaint is not actually fixed.
  function reopenTicket(id, note) {
    const mine = tickets.find((t) => t.id === id && t.studentId === studentId)
    if (!mine) return
    updateTicket(id, { status: STATUS.REOPENED, reopenedAt: new Date().toISOString(), reopenNote: note })
  }

  // ---------- Warden action ----------
  function assignTicket(id, toWorkerId) {
    if (role !== 'warden') return
    updateTicket(id, {
      workerId: toWorkerId,
      status: STATUS.ASSIGNED,
      assignedAt: new Date().toISOString(),
      startedAt: null,
    })
  }

  // ---------- Worker actions ----------
  function startRepair(id) {
    const mine = tickets.find((t) => t.id === id && t.workerId === workerId)
    if (!mine) return
    updateTicket(id, { status: STATUS.IN_PROGRESS, startedAt: new Date().toISOString() })
  }

  function resolveTicket(id, note) {
    const mine = tickets.find((t) => t.id === id && t.workerId === workerId)
    if (!mine) return
    updateTicket(id, { status: STATUS.RESOLVED, resolvedAt: new Date().toISOString(), resolutionNote: note })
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
      onChange: changeStudent,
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

  // Which nav item is highlighted.
  const activeView =
    role === 'student' ? (studentScreen === 'home' || studentScreen === 'track' ? 'home' : 'report') : view

  return (
    <Shell
      role={role}
      onRoleChange={changeRole}
      nav={NAV[role]}
      view={activeView}
      onNavigate={navigate}
      workspaceLabel={WORKSPACE_LABEL[role]}
      breadcrumb={BREADCRUMB[role]}
      profile={profile}
      identity={identity}
      mobileMeta={mobileMeta}
      hostelNote={HOSTEL_NOTE[role]}
    >
      {role === 'student' && (
        <StudentFlow
          key={studentId}
          student={student}
          tickets={visibleTickets}
          screen={studentScreen}
          setScreen={setStudentScreen}
          onCreateTickets={createTickets}
          onReopen={reopenTicket}
        />
      )}

      {role === 'warden' && <WardenFlow key={view} tickets={tickets} view={view} onAssign={assignTicket} />}

      {role === 'worker' && (
        <WorkerFlow
          key={`${workerId}-${view}`}
          worker={worker}
          tickets={visibleTickets}
          view={view}
          onStart={startRepair}
          onResolve={resolveTicket}
        />
      )}

      <p style={{ marginTop: 32 }}>
        <button type="button" className="btn btn--quiet btn--sm" onClick={resetDemoData}>
          Reset demo data
        </button>
      </p>
    </Shell>
  )
}

export default App