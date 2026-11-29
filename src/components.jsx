// src/components.jsx
import { statusLabel } from './data.js'

const STATUS_CLASS = {
  received: '',
  assigned: '',
  in_progress: 'pill--progress',
  resolved: 'pill--resolved',
  reopened: 'pill--urgent',
}

// role decides the wording: students see "Received", the warden sees "Unassigned".
export function StatusPill({ status, role }) {
  return <span className={`pill ${STATUS_CLASS[status] || ''}`}>{statusLabel(status, role)}</span>
}

export function UrgencyPill({ urgency }) {
  return <span className={urgency === 'Urgent' ? 'pill pill--urgent' : 'pill'}>{urgency}</span>
}