// src/StudentHome.jsx
import { Icon } from './icons.jsx'
import { StatusPill } from './components.jsx'
import { HOSTEL_NAME, formatWhen, locationLabel } from './data.js'

function StudentHome({ student, tickets, onVoice, onWrite, onOpen }) {
  const sorted = [...tickets].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))

  return (
    <div>
      <p className="eyebrow">YOUR ROOM. YOUR REQUESTS.</p>
      <h1 className="page-title m-only">Something not working?</h1>
      <h1 className="page-title d-only">A better room starts here.</h1>
      <p className="page-sub d-only">Report a problem in your own words. Follow it all the way to fixed.</p>

      <div className="home-grid">
        <section className="hero">
          <span className="chip-dark">
            <span className="m-only">NO TYPING NEEDED</span>
            <span className="d-only">VOICE-FIRST REPAIRS</span>
          </span>
          <h2 className="hero__title">Say it. We’ll sort it.</h2>
          <p className="hero__copy m-only">Hindi, English or Hinglish. Your choice.</p>
          <p className="hero__copy d-only">
            Hindi, English or Hinglish. No forms to figure out.
            <br />
            Speak naturally, then check the details before sending.
          </p>
          <div className="hero__actions">
            <button type="button" className="btn hero__btn" onClick={onVoice}>
              <Icon name="mic" size={22} />
              Report with voice
            </button>
            <div className="d-only">
              <button type="button" className="hero__write" onClick={onWrite}>
                <Icon name="edit" size={18} />
                Write instead
              </button>
            </div>
          </div>
        </section>

        <aside className="card loc-card d-only">
          <p className="eyebrow">YOUR LOCATION</p>
          <p className="loc-card__big">
            {student.block} / {student.room}
          </p>
          <p className="muted">{HOSTEL_NAME}</p>
          <hr className="loc-card__rule" />
          <p className="loc-card__privacy">
            <Icon name="shield" size={20} />
            Your complaints stay personal.
          </p>
          <p className="muted">Only you, your warden and the assigned worker can see your report.</p>
        </aside>
      </div>

      <div className="type-link-wrap m-only">
        <button type="button" className="type-link" onClick={onWrite}>
          <Icon name="edit" size={16} />
          Prefer to type? Write a complaint
        </button>
      </div>

      <div className="section-head">
        <h2>My complaints</h2>
        <span className="pill">{sorted.length} total</span>
      </div>
      <p className="privacy-line">
        <Icon name="shield" size={15} />
        Only complaints submitted by {student.name} appear here.
      </p>

      {sorted.length === 0 && (
        <div className="card empty-card">
          No complaints yet. Tap “Report with voice” or “Write a complaint” to log your first issue.
        </div>
      )}

      {sorted.length > 0 && (
        <>
          <div className="complaint-list">
            {sorted.map((t) => (
              <button key={t.id} type="button" className="complaint-card" onClick={() => onOpen(t)}>
                <span className="complaint-card__top">
                  <span className="complaint-card__title">{t.title}</span>
                  <StatusPill status={t.status} role="student" />
                </span>
                <span className="mono complaint-card__meta">
                  {`#${t.id}  ·  ${locationLabel(t)}  ·  ${t.category}`}
                  {t.reportCount > 1 ? ` · Shared job, ${t.reportCount} reports` : ''}
                </span>
              </button>
            ))}
          </div>

          <div className="card complaint-table">
            <div className="table-head mono">
              <span>REQUEST</span>
              <span>COMPLAINT</span>
              <span>STATUS</span>
              <span>LAST UPDATE</span>
            </div>
            {sorted.map((t) => (
              <button key={t.id} type="button" className="table-row" onClick={() => onOpen(t)}>
                <span className="mono">#{t.id}</span>
                <span>
                  <strong>{t.title}</strong>
                  <small>
                    {t.category} · {locationLabel(t)}
                  </small>
                </span>
                <span>
                  <StatusPill status={t.status} role="student" />
                </span>
                <span className="muted">{formatWhen(t.updatedAt, true)}</span>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

export default StudentHome