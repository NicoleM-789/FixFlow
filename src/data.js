// src/data.js
// Demo data, constants and helpers for FixFlow.
// This is a DEMO: everything is stored in this browser's localStorage.

export const HOSTEL_NAME = 'Sanders Hostel'

export const ROLES = [
  { id: 'student', label: 'Student' },
  { id: 'warden', label: 'Warden' },
  { id: 'worker', label: 'Worker' },
]

export const BLOCKS = ['A', 'B', 'C']
export const CATEGORIES = ['Electrical', 'Plumbing', 'Carpentry', 'Cleaning', 'Other']
export const URGENCIES = ['Normal', 'Urgent']

// A ticket moves: received -> assigned -> in_progress -> resolved (or reopened)
export const STATUS = {
  RECEIVED: 'received',
  ASSIGNED: 'assigned',
  IN_PROGRESS: 'in_progress',
  RESOLVED: 'resolved',
  REOPENED: 'reopened',
}

export const WARDEN = { name: 'Meera Sharma' }

export const STUDENTS = [
  { id: 's1', name: 'Aarav Singh', block: 'B', room: '204' },
  { id: 's2', name: 'Diya Menon', block: 'A', room: '312' },
  { id: 's3', name: 'Kabir Nair', block: 'C', room: '110' },
  { id: 's4', name: 'Neha Gupta', block: 'A', room: '018' },
  { id: 's5', name: 'Rohan Das', block: 'C', room: '112' },
  { id: 's6', name: 'Isha Verma', block: 'B', room: '108' },
]

export const WORKERS = [
  { id: 'w1', name: 'Ramesh Kumar', trade: 'Plumber', category: 'Plumbing' },
  { id: 'w2', name: 'Suresh Yadav', trade: 'Plumber', category: 'Plumbing' },
  { id: 'w3', name: 'Imran Ali', trade: 'Electrician', category: 'Electrical' },
  { id: 'w4', name: 'Mohan Lal', trade: 'Carpenter', category: 'Carpentry' },
  { id: 'w5', name: 'Geeta Devi', trade: 'Cleaner', category: 'Cleaning' },
]

// ---------- Helpers ----------

export function firstName(fullName) {
  return fullName.split(' ')[0]
}

export function studentById(id) {
  return STUDENTS.find((s) => s.id === id)
}

export function workerById(id) {
  return WORKERS.find((w) => w.id === id)
}

// "Block B" (from the AI backend) -> "B"
export function blockFromBackend(text) {
  const match = /\b([ABC])\b/i.exec(text || '')
  return match ? match[1].toUpperCase() : null
}

export function locationLabel(ticket) {
  return `${ticket.block}-${ticket.room}`
}

// "FX-1042" -> "1042"
export function shortId(id) {
  return id.replace('FX-', '')
}

export function nextTicketId(tickets) {
  const numbers = tickets.map((t) => parseInt(shortId(t.id), 10)).filter((n) => !Number.isNaN(n))
  const next = (numbers.length ? Math.max(...numbers) : 1000) + 1
  return `FX-${next}`
}

// Students see "Received", the warden sees "Unassigned" for the same status.
export function statusLabel(status, role) {
  switch (status) {
    case STATUS.RECEIVED:
      return role === 'student' ? 'Received' : 'Unassigned'
    case STATUS.ASSIGNED:
      return 'Assigned'
    case STATUS.IN_PROGRESS:
      return 'In progress'
    case STATUS.RESOLVED:
      return 'Resolved'
    case STATUS.REOPENED:
      return 'Reopened'
    default:
      return status
  }
}

function formatTime(date) {
  return date
    .toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true })
    .toUpperCase()
}

// "Today, 10:42 AM" for today, "27 Nov" for older. Pass withTime for "27 Nov, 3:15 PM".
export function formatWhen(iso, withTime = false) {
  if (!iso) return ''
  const date = new Date(iso)
  if (date.toDateString() === new Date().toDateString()) return `Today, ${formatTime(date)}`
  const day = `${date.getDate()} ${date.toLocaleString('en-IN', { month: 'short' })}`
  return withTime ? `${day}, ${formatTime(date)}` : day
}

// How many unresolved tickets does a worker currently have?
export function activeJobsFor(workerId, tickets) {
  return tickets.filter((t) => t.workerId === workerId && t.status !== STATUS.RESOLVED).length
}

// ---------- Demo tickets ----------

function at(daysAgo, hour, minute) {
  const d = new Date()
  d.setDate(d.getDate() - daysAgo)
  d.setHours(hour, minute, 0, 0)
  return d.toISOString()
}

function makeTicket(fields) {
  return {
    description: '',
    originalReport: '',
    language: 'English',
    workerId: null,
    assignedAt: null,
    startedAt: null,
    resolvedAt: null,
    resolutionNote: '',
    ...fields,
    updatedAt: fields.updatedAt || fields.createdAt,
  }
}

export function buildSeedTickets() {
  return [
    makeTicket({
      id: 'FX-1041', studentId: 's2', block: 'A', room: '312',
      title: 'Sparking switchboard', category: 'Electrical', urgency: 'Urgent',
      description: 'The switchboard near the bed is sparking when a plug is inserted.',
      status: STATUS.RECEIVED, createdAt: at(0, 10, 28),
    }),
    makeTicket({
      id: 'FX-1040', studentId: 's3', block: 'C', room: '110',
      title: 'Blocked drain', category: 'Plumbing', urgency: 'Urgent',
      description: 'The bathroom drain is blocked and water is not going down.',
      status: STATUS.ASSIGNED, workerId: 'w1', createdAt: at(0, 10, 14),
      assignedAt: at(0, 10, 35), updatedAt: at(0, 10, 35),
    }),
    makeTicket({
      id: 'FX-1039', studentId: 's1', block: 'B', room: '204',
      title: 'Fan not working', category: 'Electrical', urgency: 'Normal',
      description: 'The ceiling fan stopped working this morning.',
      status: STATUS.IN_PROGRESS, workerId: 'w3', createdAt: at(0, 9, 56),
      assignedAt: at(0, 10, 5), startedAt: at(0, 10, 20), updatedAt: at(0, 10, 20),
    }),
    makeTicket({
      id: 'FX-1038', studentId: 's4', block: 'A', room: '018',
      title: 'Loose washbasin tap', category: 'Plumbing', urgency: 'Normal',
      description: 'The washbasin tap is loose and wobbles when turned.',
      status: STATUS.IN_PROGRESS, workerId: 'w1', createdAt: at(1, 16, 5),
      assignedAt: at(1, 16, 40), startedAt: at(0, 9, 30), updatedAt: at(0, 9, 30),
    }),
    makeTicket({
      id: 'FX-1037', studentId: 's5', block: 'C', room: '112',
      title: 'Broken door latch', category: 'Carpentry', urgency: 'Normal',
      description: 'The door latch is broken and the door does not stay closed.',
      status: STATUS.RECEIVED, createdAt: at(1, 14, 30),
    }),
    makeTicket({
      id: 'FX-1036', studentId: 's6', block: 'B', room: '108',
      title: 'Tube light flickering', category: 'Electrical', urgency: 'Normal',
      description: 'The tube light keeps flickering at night.',
      status: STATUS.RESOLVED, workerId: 'w3', createdAt: at(1, 11, 10),
      assignedAt: at(1, 11, 45), startedAt: at(1, 14, 50), resolvedAt: at(1, 15, 40),
      resolutionNote: 'Replaced the tube light and starter. Working normally.',
      updatedAt: at(1, 15, 40),
    }),
    makeTicket({
      id: 'FX-1018', studentId: 's1', block: 'B', room: '204',
      title: 'Cupboard hinge repaired', category: 'Carpentry', urgency: 'Normal',
      description: 'The cupboard door hinge was loose.',
      status: STATUS.RESOLVED, workerId: 'w4', createdAt: at(4, 10, 0),
      assignedAt: at(4, 10, 30), startedAt: at(4, 14, 0), resolvedAt: at(4, 15, 15),
      resolutionNote: 'Replaced the loose hinge and tightened the screws.',
      updatedAt: at(4, 15, 15),
    }),
  ]
}


const STORAGE_KEY = 'fixflow_tickets_v2'

export function loadTickets() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved) {
      const parsed = JSON.parse(saved)
      if (Array.isArray(parsed)) return parsed
    }
  } catch {
    // Storage blocked or broken: fall back to demo data.
  }
  return buildSeedTickets()
}

export function saveTickets(tickets) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tickets))
  } catch {
    // If saving fails, the app still works for this session.
  }
}
// ---------- Fallbacks for when the AI is unavailable ----------

const CATEGORY_WORDS = {
  Plumbing: ['tap', 'leak', 'leaking', 'drain', 'water', 'pipe', 'flush', 'toilet', 'bathroom', 'washbasin', 'shower', 'nal', 'paani', 'pani'],
  Electrical: ['fan', 'light', 'switch', 'socket', 'plug', 'spark', 'sparking', 'bulb', 'tube', 'wire', 'power', 'current', 'bijli', 'board'],
  Carpentry: ['door', 'latch', 'lock', 'hinge', 'cupboard', 'almirah', 'bed', 'window', 'chair', 'table', 'desk', 'darwaza'],
  Cleaning: ['clean', 'dirty', 'garbage', 'dust', 'sweep', 'smell', 'cockroach', 'safai', 'kachra'],
}
const URGENT_WORDS = ['spark', 'sparking', 'fire', 'smoke', 'shock', 'flood', 'flooding', 'urgent']

function wordsOf(text) {
  return (text || '').toLowerCase().split(/\W+/).filter(Boolean)
}

export function guessCategory(text) {
  const words = wordsOf(text)
  let best = 'Other'
  let bestScore = 0
  for (const [category, list] of Object.entries(CATEGORY_WORDS)) {
    const score = words.filter((w) => list.includes(w)).length
    if (score > bestScore) {
      best = category
      bestScore = score
    }
  }
  return best
}

export function guessUrgency(text) {
  return wordsOf(text).some((w) => URGENT_WORDS.includes(w)) ? 'Urgent' : 'Normal'
}

// "Plumbing issue, B-204"
export function fallbackTitle(category, block, room) {
  return `${category === 'Other' ? 'Maintenance' : category} issue, ${block}-${room}`
}