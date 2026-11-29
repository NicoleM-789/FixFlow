// src/StudentReview.jsx
import { Icon } from './icons.jsx'
import { BackHeader } from './StudentCompose.jsx'
import { BLOCKS, CATEGORIES, HOSTEL_NAME, STATUS, URGENCIES } from './data.js'
import Mic from './Mic.jsx'
function Editable({ children }) {
  return (
    <div className="field-wrap">
      {children}
      <Icon name="edit" size={16} className="field-edit" />
    </div>
  )
}

function StudentReview({
  review,
  place,
  setPlace,
  originalText,
  ownTickets,
  formError,
  submitting,
  onBack,
  onEditText,
  onUpdateIssue,
  onRemoveIssue,
  onRetry,
  onManual,
  onSubmit,
}) {
  const { status, issues, message, clarification } = review
  const ready = status === 'ready'

  // Privacy-safe duplicate check: only this student's OWN open complaints are compared.
  const duplicate = ready
    ? ownTickets.find(
        (t) =>
          t.status !== STATUS.RESOLVED &&
          t.block === place.block &&
          t.room === place.room.trim() &&
          issues.some((i) => i.category === t.category),
      )
    : null

  return (
    <div className="flow">
      <BackHeader title="Check your complaint" onBack={onBack} />
      <p className="eyebrow">02 / REVIEW &amp; EDIT</p>

      {status === 'loading' && (
        <div className="banner" role="status">
          <span className="spinner" aria-hidden="true" />
          <div>
            <strong>Reading your complaint…</strong>
            <span className="sub">Free AI models can take a few seconds.</span>
          </div>
        </div>
      )}

      {status === 'error' && (
        <div className="notice notice--error" role="alert">
          {message}
          <div className="notice-actions">
            <button type="button" className="btn btn--dark btn--sm" onClick={onRetry}>
              Try again
            </button>
            <button type="button" className="btn btn--ghost btn--sm" onClick={onManual}>
              Fill in the details myself
            </button>
            <button type="button" className="btn btn--ghost btn--sm" onClick={onEditText}>
              Edit what I said
            </button>
          </div>
        </div>
      )}

      {ready && (
        <>
          <div className="banner">
            <Icon name="check" size={20} />
            <span>
              {issues.length > 1
                ? `I found ${issues.length} problems. Check each one.`
                : 'I picked out the details. Is this right?'}
            </span>
          </div>

          {clarification && <div className="notice notice--warn">{clarification}</div>}
          {duplicate && (
            <div className="notice notice--warn">
              There is already an open {duplicate.category} job for this room (#{duplicate.id}). If this is the same
              issue, your report will be added to that job.
            </div>
          )}

          <div className="heard">
            <p className="field-label">WHAT WE HEARD</p>
            <p className="heard__text">“{originalText}”</p>
            <button type="button" className="text-link" onClick={onEditText}>
              <Icon name="edit" size={14} />
              Edit what you said
            </button>
          </div>

          {issues.map((issue, index) => (
            <section className="issue-block" key={issue.key}>
              {issues.length > 1 && (
                <div className="issue-head">
                  <span className="eyebrow">{`ISSUE ${index + 1} OF ${issues.length}`}</span>
                  <button type="button" className="text-link" onClick={() => onRemoveIssue(issue.key)}>
                    Remove
                  </button>
                </div>
              )}

                            <div className="field">
                <label className="field-label" htmlFor={`title-${issue.key}`}>
                  Issue title
                </label>
                <Editable>
                  <input
                    id={`title-${issue.key}`}
                    className="input"
                    value={issue.title}
                    maxLength={120}
                    onChange={(e) => onUpdateIssue(issue.key, { title: e.target.value })}
                  />
                </Editable>
                <Mic
                  label="Dictate title"
                  onText={(t) => onUpdateIssue(issue.key, { title: t.slice(0, 120) })}
                />
              </div>

              <div className="field">
                <label className="field-label" htmlFor={`details-${issue.key}`}>
                  What happened {issues.length > 1 ? '(optional)' : ''}
                </label>
                <Editable>
                  <textarea
                    id={`details-${issue.key}`}
                    className="input"
                    value={issue.details}
                    placeholder="Anything the worker should know"
                    onChange={(e) => onUpdateIssue(issue.key, { details: e.target.value })}
                  />
                </Editable>
                <Mic
                  label="Dictate details"
                  onText={(t) =>
                    onUpdateIssue(issue.key, { details: issue.details ? `${issue.details} ${t}` : t })
                  }
                />
              </div>

              {index === 0 && (
                <div className="two-col" style={{ marginTop: 18 }}>
                  <div>
                    <label className="field-label" htmlFor="r-block">
                      Block
                    </label>
                    <Editable>
                      <select
                        id="r-block"
                        className="input select-input"
                        value={place.block}
                        onChange={(e) => setPlace({ ...place, block: e.target.value })}
                      >
                        {BLOCKS.map((b) => (
                          <option key={b} value={b}>
                            {b}
                          </option>
                        ))}
                      </select>
                    </Editable>
                  </div>
                  <div>
                    <label className="field-label" htmlFor="r-room">
                      Room
                    </label>
                    <Editable>
                      <input
                        id="r-room"
                        className="input"
                        value={place.room}
                        onChange={(e) => setPlace({ ...place, room: e.target.value })}
                      />
                    </Editable>
                  </div>
                </div>
              )}

              <div className="field">
                <label className="field-label" htmlFor={`cat-${issue.key}`}>
                  Category
                </label>
                <Editable>
                  <select
                    id={`cat-${issue.key}`}
                    className="input select-input"
                    value={issue.category}
                    onChange={(e) => onUpdateIssue(issue.key, { category: e.target.value })}
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </Editable>
              </div>

              <div className="field">
                <span className="field-label">Urgency</span>
                <div className="urgency-toggle">
                  {URGENCIES.map((u) => (
                    <button
                      key={u}
                      type="button"
                      className={u === issue.urgency ? 'urgency-btn is-active' : 'urgency-btn'}
                      aria-pressed={u === issue.urgency}
                      onClick={() => onUpdateIssue(issue.key, { urgency: u })}
                    >
                      {u === issue.urgency && <span className="dot" />}
                      {u}
                    </button>
                  ))}
                </div>
              </div>
            </section>
          ))}

          <p className="hint">Urgent = injury risk, flooding or electrical danger.</p>
          <p className="privacy-line" style={{ marginTop: 14 }}>
            <Icon name="shield" size={15} />
            Shared only with your warden and assigned worker.
          </p>

          {formError && <div className="notice notice--error">{formError}</div>}

          <div className="action-bar">
            <button type="button" className="btn btn--block" disabled={submitting} onClick={onSubmit}>
              {submitting ? 'Saving report…' : issues.length > 1 ? `Submit ${issues.length} complaints` : 'Submit complaint'}
              <Icon name="arrow-right" size={18} />
            </button>
            <p className="action-bar__foot">FixFlow · {HOSTEL_NAME}</p>
          </div>
        </>
      )}
    </div>
  )
}

export default StudentReview