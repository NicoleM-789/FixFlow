// src/WardenFlow.jsx
import { useState, useEffect } from 'react'
import './ops.css'
import { Icon } from './icons.jsx'
import { StatusPill, UrgencyPill } from './components.jsx'
import WardenAssign, { findSimilar } from './WardenAssign.jsx'
import {
  BLOCKS,
  CATEGORIES,
  URGENCIES,
  STATUS,
  WORKERS,
  activeJobsFor,
  firstName,
  formatWhen,
  locationLabel,
  shortId,
  statusLabel,
  workerById,
} from './data.js'

const TABS = [
  { id: 'all', label: 'All complaints' },
  { id: 'unassigned', label: 'Unassigned' },
  { id: 'ongoing', label: 'Ongoing' },
  { id: 'resolved', label: 'Resolved' },
]

const NO_FILTERS = { block: '', room: '', category: '', urgency: '' }

function pad2(n) {
  return String(n).padStart(2, '0')
}

function groupOf(ticket) {
  if (ticket.status === STATUS.RESOLVED) return 'resolved'
  if (ticket.status === STATUS.RECEIVED) return 'unassigned'
  return 'ongoing'
}

function FilterSelect({ label, value, onChange, options }) {
  return (
    <div className="filter-wrap">
      <select className="filter-select" aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">{label}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <Icon name="down" size={16} className="filter-chev" />
    </div>
  )
}

function Stat({ number, label, sub, attention }) {
  return (
    <div className={attention ? 'stat stat--attention' : 'stat'}>
      <span className="stat__num">{pad2(number)}</span>
      <div>
        <p className="stat__label">{label}</p>
        <p className="stat__sub">{sub}</p>
      </div>
    </div>
  )
}

function WardenFlow({ tickets, view, onAssign }) {
  const [screen, setScreen] = useState('list') // 'list' or 'detail'
  const [selectedId, setSelectedId] = useState(null)
  const [tab, setTab] = useState('all')
  const [filters, setFilters] = useState(NO_FILTERS)
  const [showFilters, setShowFilters] = useState(false)
  const [toast, setToast] = useState(null)
  const [markId, setMarkId] = useState(null)

  // Hide the "assigned" message after a few seconds.
  useEffect(() => {
    if (!toast) return undefined
    const timer = setTimeout(() => setToast(null), 6000)
    return () => clearTimeout(timer)
  }, [toast])

  const counts = {
    all: tickets.length,
    unassigned: tickets.filter((t) => groupOf(t) === 'unassigned').length,
    ongoing: tickets.filter((t) => groupOf(t) === 'ongoing').length,
    resolved: tickets.filter((t) => groupOf(t) === 'resolved').length,
  }

  const roomOptions = [...new Set(tickets.map(locationLabel))].sort()
  const hasFilters = Object.values(filters).some(Boolean)

  const shown = tickets
    .filter(
      (t) =>
        (tab === 'all' || groupOf(t) === tab) &&
        (!filters.block || t.block === filters.block) &&
        (!filters.room || locationLabel(t) === filters.room) &&
        (!filters.category || t.category === filters.category) &&
        (!filters.urgency || t.urgency === filters.urgency),
    )
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))

  function openTicket(ticket) {
    setSelectedId(ticket.id)
    setScreen('detail')
  }

  async function handleAssign(ticketId, workerId) {
    const saved = await onAssign(ticketId, workerId)
    if (!saved) return
    const worker = workerById(workerId)
    setToast({
      title: `Assigned to ${worker ? worker.name : 'worker'}`,
      text: 'The student and worker can now see the assignment.',
    })
    setMarkId(ticketId)
    setScreen('list')
  }

  // ---------- Maintenance team ----------
  if (view === 'team') {
    return (
      <div>
        <p className="eyebrow">MAINTENANCE TEAM</p>
        <h1 className="page-title">Your team, at a glance.</h1>
        <p className="page-sub">Who is on the job right now.</p>
        <div className="team-grid">
          {WORKERS.map((w) => {
            const jobs = activeJobsFor(w.id, tickets)
            return (
              <div className="card team-card" key={w.id}>
                <div>
                  <strong>{w.name}</strong>
                  <span className="muted">{w.trade}</span>
                </div>
                <span className={jobs > 0 ? 'pill pill--progress' : 'pill pill--resolved'}>
                  {jobs > 0 ? `${jobs} active job${jobs === 1 ? '' : 's'}` : 'Free'}
                </span>
              </div>
            )
          })}
        </div>
      </div>
    )
  }

  // ---------- One complaint: assign / details ----------
  if (screen === 'detail') {
    const ticket = tickets.find((t) => t.id === selectedId)
    if (ticket) {
      return (
        <WardenAssign
          key={ticket.id}
          ticket={ticket}
          tickets={tickets}
          onBack={() => setScreen('list')}
          onAssign={handleAssign}
        />
      )
    }
  }

  // ---------- The queue ----------
  function actionFor(ticket) {
    if (ticket.status === STATUS.RECEIVED) return { label: 'Assign', dark: true }
    if (ticket.status === STATUS.REOPENED) return { label: 'Review', dark: true }
    return { label: 'View', dark: false }
  }

  return (
    <div>
      <div className="ops-head">
        <div>
          <p className="eyebrow ops-d">OPERATIONS / LIVE QUEUE</p>
          <p className="eyebrow ops-m">HOSTEL OPERATIONS</p>
          <h1 className="page-title ops-d">Hostel, under control.</h1>
          <h1 className="page-title ops-m">Every request. In view.</h1>
          <p className="page-sub ops-d">Every complaint across Sanders Hostel. Assign clearly. Close the loop.</p>
        </div>
        {toast && (
          <div className="toast" role="status">
            <Icon name="check" size={20} />
            <div>
              <strong>{toast.title}</strong>
              <span>{toast.text}</span>
            </div>
          </div>
        )}
      </div>

      <div className="ops-d">
        <div className="stats">
          <Stat number={counts.all} label="Total complaints" sub="Across all blocks" />
          <Stat number={counts.unassigned} label="Awaiting assignment" sub="Needs your attention" attention />
          <Stat number={counts.ongoing} label="Ongoing repairs" sub="Assigned or in progress" />
          <Stat number={counts.resolved} label="Resolved" sub="Repair notes shared" />
        </div>
      </div>

      <div className="ops-m">
        <div className="m-stats">
          <div>
            <strong>{pad2(counts.unassigned)}</strong>
            <span>Unassigned</span>
          </div>
          <div>
            <strong>{pad2(counts.ongoing)}</strong>
            <span>Ongoing</span>
          </div>
          <div>
            <strong>{pad2(counts.resolved)}</strong>
            <span>Resolved</span>
          </div>
        </div>
        <div className="section-row">
          <h2>All complaints</h2>
          <span className="pill">{counts.all}</span>
        </div>
        <button type="button" className="filter-toggle" onClick={() => setShowFilters((v) => !v)}>
          Block · Room · Category · Urgency
        </button>
      </div>

      <div className="tabs" role="tablist">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            className={tab === t.id ? 'tab is-active' : 'tab'}
            onClick={() => setTab(t.id)}
          >
            {t.label}
            <span className="tab-count">{counts[t.id]}</span>
          </button>
        ))}
      </div>

      <div className={showFilters ? 'filters is-open' : 'filters'}>
        <FilterSelect
          label="Block: All blocks"
          value={filters.block}
          onChange={(v) => setFilters({ ...filters, block: v })}
          options={BLOCKS.map((b) => ({ value: b, label: `Block: ${b}` }))}
        />
        <FilterSelect
          label="Room: Any room"
          value={filters.room}
          onChange={(v) => setFilters({ ...filters, room: v })}
          options={roomOptions.map((r) => ({ value: r, label: `Room: ${r}` }))}
        />
        <FilterSelect
          label="Category: All categories"
          value={filters.category}
          onChange={(v) => setFilters({ ...filters, category: v })}
          options={CATEGORIES.map((c) => ({ value: c, label: `Category: ${c}` }))}
        />
        <FilterSelect
          label="Urgency: Any urgency"
          value={filters.urgency}
          onChange={(v) => setFilters({ ...filters, urgency: v })}
          options={URGENCIES.map((u) => ({ value: u, label: `Urgency: ${u}` }))}
        />
        <button type="button" className="btn btn--quiet reset-btn" disabled={!hasFilters} onClick={() => setFilters(NO_FILTERS)}>
          Reset filters
        </button>
      </div>

      {shown.length === 0 && <div className="card empty-box">No complaints match these filters.</div>}

      {shown.length > 0 && (
        <>
          <div className="ops-d">
            <div className="card q-table">
              <div className="q-head mono">
                <span>REQUEST</span>
                <span>ROOM</span>
                <span>COMPLAINT</span>
                <span>URGENCY</span>
                <span>STATUS</span>
                <span>ASSIGNED TO</span>
                <span>ACTION</span>
              </div>
              {shown.map((t) => {
                const action = actionFor(t)
                const worker = workerById(t.workerId)
                const duplicate = findSimilar(t, tickets).length > 0
                const reportSummary = t.reportCount > 1 ? ` · ${t.reportCount} reports` : duplicate ? ' · Possible duplicate' : ''
                return (
                  <div key={t.id} className={t.id === markId ? 'q-row is-new' : 'q-row'}>
                    <span className="mono q-id">#{shortId(t.id)}</span>
                    <strong className="q-room">{locationLabel(t)}</strong>
                    <span>
                      <span className="q-title">{t.title}</span>
                      <span className="q-sub">
                        {t.category} · {formatWhen(t.createdAt, true)}
                        {reportSummary}
                      </span>
                    </span>
                    <span>
                      <UrgencyPill urgency={t.urgency} />
                    </span>
                    <span>
                      <StatusPill status={t.status} role="warden" />
                    </span>
                    <span className="q-worker">{worker ? worker.name : '—'}</span>
                    <span>
                      <button
                        type="button"
                        className={action.dark ? 'btn btn--dark btn--sm' : 'btn btn--quiet btn--sm'}
                        onClick={() => openTicket(t)}
                      >
                        {action.label}
                        <Icon name="arrow-right" size={13} />
                      </button>
                    </span>
                  </div>
                )
              })}
            </div>
          </div>

          <div className="ops-m">
            <div className="q-cards">
              {shown.map((t) => {
                const worker = workerById(t.workerId)
                const duplicate = findSimilar(t, tickets).length > 0
                const reportSummary = t.reportCount > 1 ? ` · ${t.reportCount} reports` : duplicate ? ' · Possible duplicate' : ''
                return (
                  <button key={t.id} type="button" className="q-card" onClick={() => openTicket(t)}>
                    <span className="q-card__top">
                      <span className="q-card__room">{locationLabel(t)}</span>
                      <UrgencyPill urgency={t.urgency} />
                    </span>
                    <span className="q-card__title">{t.title}</span>
                    <span className="q-card__meta">
                      {statusLabel(t.status, 'warden')}
                      {worker ? ` · ${firstName(worker.name)}` : ''}
                      {reportSummary}
                    </span>
                    <Icon name="chevron-right" size={18} className="q-card__chev" />
                  </button>
                )
              })}
            </div>
          </div>
        </>
      )}

      <p className="q-foot">
        Showing {shown.length} of {tickets.length} complaints
      </p>
    </div>
  )
}

export default WardenFlow