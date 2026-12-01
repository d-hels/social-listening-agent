import { LIFE_EVENT_LABELS } from '../lifeEvents.js'

// An overview of the current results: key numbers, and how many relevant
// posts there are per life event. Clicking a life event filters the posts.

function Dashboard({ found, relevant, toReview, sent, eventCounts, selectedEvent, onSelectEvent }) {
  const stats = [
    { label: 'Posts found', value: found },
    { label: 'Relevant', value: relevant },
    { label: 'To review', value: toReview },
    { label: 'Replies sent (all time)', value: sent },
  ]

  // Every event except "none", most common first.
  const events = Object.keys(LIFE_EVENT_LABELS)
    .filter((event) => event !== 'none')
    .sort((a, b) => (eventCounts[b] ?? 0) - (eventCounts[a] ?? 0))
  const maxCount = Math.max(1, ...Object.values(eventCounts))

  return (
    <section className="dashboard" aria-label="Dashboard">
      <div className="stats">
        {stats.map((stat) => (
          <div key={stat.label} className="stat">
            <div className="stat-label">{stat.label}</div>
            <div className="stat-value">{stat.value}</div>
          </div>
        ))}
      </div>

      <div className="event-chart">
        <div className="event-chart-header">
          <h2>Relevant posts by life event</h2>
          {selectedEvent && (
            <button type="button" className="link-button" onClick={() => onSelectEvent(null)}>
              Show all events
            </button>
          )}
        </div>
        {events.map((event) => {
          const count = eventCounts[event] ?? 0
          const isSelected = selectedEvent === event
          return (
            <button
              key={event}
              type="button"
              className={`event-row ${isSelected ? 'selected' : ''}`}
              aria-pressed={isSelected}
              disabled={count === 0}
              title={count > 0 ? `Show only: ${LIFE_EVENT_LABELS[event]}` : undefined}
              onClick={() => onSelectEvent(isSelected ? null : event)}
            >
              <span className="event-name">{LIFE_EVENT_LABELS[event]}</span>
              <span className="event-track">
                {count > 0 && <span className="event-bar" style={{ width: `${(count / maxCount) * 100}%` }} />}
              </span>
              <span className="event-count">{count}</span>
            </button>
          )
        })}
      </div>
    </section>
  )
}

export default Dashboard
