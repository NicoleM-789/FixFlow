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
  studentById,
  workerById,
} from './data.js'
import {
  bootstrapTickets,
  createTickets as saveNewTickets,
  getTickets,
  resetTickets,
  updateTicket as saveTicketChanges,
} from './api.js'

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
  const [tickets, setTickets] = useState([])
  const [ticketsLoading, setTicketsLoading] = useState(true)
  const [apiError, setApiError] = useState('')

  async function loadSavedTickets() {
    setTicketsLoading(true)
    setApiError('')
    try {
      let stored = await getTickets()
      if (stored.length === 0) stored = await bootstrapTickets(loadTickets())
      setTickets(stored)
    } catch (error) {
      setApiError(error.message)
    } finally {
      setTicketsLoading(false)
    }
  }

  useEffect(() => {
    let active = true
    async function initializeTickets() {
      try {
        let stored = await getTickets()
        if (stored.length === 0) stored = await bootstrapTickets(loadTickets())
        if (active) setTickets(stored)
      } catch (error) {
        if (active) setApiError(error.message)
      } finally {
        if (active) setTicketsLoading(false)
      }
    }
    initializeTickets()
    return () => {
      active = false
    }
  }, [])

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

  async function resetDemoData() {
    setApiError('')
    try {
      setTickets(await resetTickets(buildSeedTickets()))
      setStudentScreen('home')
    } catch (error) {
      setApiError(error.message)
    }
  }

  async function updateTicket(id, changes) {
    setApiError('')
    try {
      const updated = await saveTicketChanges(id, changes)
      setTickets((previous) => previous.map((ticket) => ticket.id === id ? updated : ticket))
      return true
    } catch (error) {
      setApiError(error.message)
      return false
    }
  }

  // ---------- Student actions ----------

  // A student confirms a report: each issue is created or merged into an open job.
  async function createTickets(drafts) {
    setApiError('')
    try {
      const outcomes = await saveNewTickets(studentId, drafts)
      setTickets((previous) => {
        const byId = new Map(previous.map((ticket) => [ticket.id, ticket]))
        for (const { ticket } of outcomes) byId.set(ticket.id, ticket)
        return [...byId.values()]
      })
      return outcomes
    } catch (error) {
      setApiError(error.message)
      throw error
    }
  }

  // A student says a "resolved" complaint is not actually fixed.
  function reopenTicket(id, note) {
    const mine = tickets.find((t) =>
      t.id === id && (t.studentId === studentId || t.reporterIds?.includes(studentId)),
    )
    if (!mine) return
    return updateTicket(id, { status: STATUS.REOPENED, reopenedAt: new Date().toISOString(), reopenNote: note })
  }

  // ---------- Warden action ----------
  function assignTicket(id, toWorkerId) {
    if (role !== 'warden') return Promise.resolve(false)
    return updateTicket(id, {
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
    if (!mine) return Promise.resolve(false)
    return updateTicket(id, { status: STATUS.RESOLVED, resolvedAt: new Date().toISOString(), resolutionNote: note })
  }

  // PRIVACY (demo filter): each role only gets the tickets it is allowed to see.
  let visibleTickets = tickets
  if (role === 'student') {
    visibleTickets = tickets.filter((t) => t.studentId === studentId || t.reporterIds?.includes(studentId))
  }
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
      {apiError && (
        <div className="notice notice--error" role="alert">
          {apiError}
          {!tickets.length && (
            <button type="button" className="btn btn--ghost btn--sm" onClick={loadSavedTickets}>
              Retry
            </button>
          )}
        </div>
      )}
      {ticketsLoading ? (
        <p role="status">Loading saved complaints…</p>
      ) : (
        <>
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
        </>
      )}
    </Shell>
  )
}

export default App