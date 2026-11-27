// src/data.js
// Demo data + helpers for saving/loading complaints in the browser (localStorage).

export const BLOCKS = ['Block A', 'Block B', 'Block C']

export const CATEGORIES = ['Electrical', 'Plumbing', 'Carpentry', 'Cleaning', 'Other']

export const URGENCIES = ['Normal', 'Urgent']

export const STATUSES = ['Open', 'Assigned', 'Fixed']

export const WORKERS = [
  { id: 'w1', name: 'Ramesh', skill: 'Electrical' },
  { id: 'w2', name: 'Sunita', skill: 'Plumbing' },
  { id: 'w3', name: 'Imran', skill: 'Carpentry' },
  { id: 'w4', name: 'Geeta', skill: 'Cleaning' },
]

const STORAGE_KEY = 'fixflow_complaints_v1'

// Helper: an ISO date string for "some hours ago", so demo data looks recent.
function hoursAgo(hours) {
  return new Date(Date.now() - hours * 60 * 60 * 1000).toISOString()
}

export const SEED_COMPLAINTS = [
  {
    id: 'c1',
    block: 'Block A',
    room: '204',
    issue: 'Ceiling fan is not working',
    category: 'Electrical',
    urgency: 'Normal',
    workerId: 'w1',
    status: 'Assigned',
    createdAt: hoursAgo(20),
  },
  {
    id: 'c2',
    block: 'Block B',
    room: '112',
    issue: 'Tap in bathroom is leaking continuously',
    category: 'Plumbing',
    urgency: 'Urgent',
    workerId: null,
    status: 'Open',
    createdAt: hoursAgo(3),
  },
  {
    id: 'c3',
    block: 'Block A',
    room: '310',
    issue: 'Study table drawer is broken',
    category: 'Carpentry',
    urgency: 'Normal',
    workerId: 'w3',
    status: 'Assigned',
    createdAt: hoursAgo(30),
  },
  {
    id: 'c4',
    block: 'Block C',
    room: '021',
    issue: 'Corridor light is flickering',
    category: 'Electrical',
    urgency: 'Normal',
    workerId: 'w1',
    status: 'Fixed',
    createdAt: hoursAgo(50),
  },
]

// Read complaints from localStorage. If nothing is saved yet (or it is broken),
// fall back to the demo complaints.
export function loadComplaints() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved) return JSON.parse(saved)
  } catch {
    // Ignore errors (e.g. storage blocked) and use demo data instead.
  }
  return SEED_COMPLAINTS
}

// Save the complaint list to localStorage.
export function saveComplaints(complaints) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(complaints))
  } catch {
    // If saving fails, the app still works for this session.
  }
}