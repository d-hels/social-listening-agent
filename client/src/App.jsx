import { useEffect, useRef, useState } from 'react'
import { analyzePosts, searchPosts } from './api.js'
import { loadSaved, save } from './storage.js'
import Dashboard from './components/Dashboard.jsx'
import SearchForm from './components/SearchForm.jsx'
import PostCard from './components/PostCard.jsx'

// Posts are sent to the AI in chunks, so results appear progressively.
// Small chunks also suit the free AI tier, which limits tokens per minute.
const ANALYZE_CHUNK_SIZE = 10

// No point trying more posts after these: 429 = AI limit reached, 503 = no valid key.
const STOP_STATUSES = [429, 503]

// Used to sort analyzed posts: most relevant first.
const RELEVANCE_RANK = { high: 0, medium: 1, low: 2 }

// Contacts are per person, not per post.
const authorKey = (post) => `${post.platform}:${post.author.id}`

// What was saved in this browser last time.
const saved = loadSaved()

function App() {
  const [posts, setPosts] = useState(saved.posts ?? [])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState(null)
  const [warnings, setWarnings] = useState([])
  const [hasSearched, setHasSearched] = useState(false)

  // AI results, keyed by post id.
  const [analyses, setAnalyses] = useState(saved.analyses ?? {})
  // 'idle' | 'analyzing' | 'done' | 'error'
  const [analysisState, setAnalysisState] = useState('idle')
  const [analysisError, setAnalysisError] = useState(null)

  // The reviewer's edits to each reply, and what they decided, keyed by post id.
  const [drafts, setDrafts] = useState(saved.drafts ?? {})
  const [statuses, setStatuses] = useState(saved.statuses ?? {})

  // Who was already contacted, keyed by authorKey.
  const [contacts, setContacts] = useState(saved.contacts ?? {})

  // 'relevant' shows only posts the AI rated high or medium.
  const [filter, setFilter] = useState('relevant')
  // A life event picked in the dashboard, or null for all of them.
  const [selectedEvent, setSelectedEvent] = useState(null)

  // Goes up by one on every search, so an older analysis knows to stop.
  const searchId = useRef(0)

  // Save after every change.
  useEffect(() => {
    save({ posts, analyses, drafts, statuses, contacts })
  }, [posts, analyses, drafts, statuses, contacts])

  function handleMarkSent(post) {
    const contact = { postId: post.id, contactedAt: new Date().toISOString() }
    setContacts((prev) => ({ ...prev, [authorKey(post)]: contact }))
  }

  function handleUndoSent(post) {
    setContacts((prev) => ({ ...prev, [authorKey(post)]: null }))
  }

  async function runAnalysis(foundPosts, id) {
    setAnalysisState('analyzing')
    setAnalysisError(null)
    let anyFailed = false

    for (let i = 0; i < foundPosts.length; i += ANALYZE_CHUNK_SIZE) {
      const chunk = foundPosts.slice(i, i + ANALYZE_CHUNK_SIZE)
      try {
        const { results, failedIds } = await analyzePosts(chunk)
        if (id !== searchId.current) return
        if (failedIds.length > 0) anyFailed = true

        const byId = Object.fromEntries(results.map((r) => [r.id, r]))
        setAnalyses((prev) => ({ ...prev, ...byId }))
        // Start each draft from the AI's suggestion.
        setDrafts((prev) => ({
          ...prev,
          ...Object.fromEntries(results.map((r) => [r.id, r.reply])),
        }))
      } catch (err) {
        if (id !== searchId.current) return
        anyFailed = true
        setAnalysisError(err.message)
        if (STOP_STATUSES.includes(err.status)) break
      }
    }

    if (anyFailed) {
      setAnalysisError((prev) => prev || 'Some posts could not be analyzed.')
    }
    setAnalysisState(anyFailed ? 'error' : 'done')
  }

  async function handleSearch(keywords) {
    const id = ++searchId.current
    setIsLoading(true)
    setError(null)
    setWarnings([])
    setAnalyses({})
    setDrafts({})
    setSelectedEvent(null)
    setAnalysisState('idle')
    setAnalysisError(null)

    let found = []
    try {
      const data = await searchPosts(keywords)
      found = data.posts
      setPosts(found)
      // Some keywords may have failed even though others worked.
      setWarnings(data.errors)
    } catch (err) {
      setError(err.message)
      setPosts([])
    } finally {
      setIsLoading(false)
      setHasSearched(true)
    }

    if (found.length > 0) {
      runAnalysis(found, id)
    }
  }

  // Before the AI has finished, show everything; after, apply the filter.
  const isAnalyzed = (post) => Boolean(analyses[post.id])
  const isRelevant = (post) => isAnalyzed(post) && analyses[post.id].relevance !== 'low'

  // Numbers for the dashboard.
  const relevantPosts = posts.filter(isRelevant)
  const toReviewCount = relevantPosts.filter((post) => !statuses[post.id] && !contacts[authorKey(post)]).length
  const sentCount = Object.values(contacts).filter(Boolean).length
  const eventCounts = {}
  for (const post of relevantPosts) {
    const event = analyses[post.id].lifeEvent
    eventCounts[event] = (eventCounts[event] ?? 0) + 1
  }
  const approvedCount = posts.filter((post) => statuses[post.id] === 'approved' && !contacts[authorKey(post)]).length

  const visiblePosts = posts
    .filter((post) => !selectedEvent || (isRelevant(post) && analyses[post.id].lifeEvent === selectedEvent))
    .filter((post) => filter === 'all' || !isAnalyzed(post) || isRelevant(post))
    .sort((a, b) => {
      const rankA = isAnalyzed(a) ? RELEVANCE_RANK[analyses[a.id].relevance] : 3
      const rankB = isAnalyzed(b) ? RELEVANCE_RANK[analyses[b.id].relevance] : 3
      return rankA - rankB
    })

  return (
    <main className="app">
      <header className="app-header">
        <h1>Social Listening Outreach Agent</h1>
        <p>Find people publicly talking about life events, then review a suggested reply for each one.</p>
      </header>

      <SearchForm onSearch={handleSearch} isLoading={isLoading} />

      {error && <div className="alert alert-error">{error}</div>}
      {warnings.length > 0 && (
        <div className="alert alert-warning">
          Some searches failed: {warnings.map((w) => w.keyword).join(', ')}
        </div>
      )}
      {analysisError && <div className="alert alert-warning">{analysisError}</div>}

      {!isLoading && !error && posts.length > 0 && (
        <Dashboard
          found={posts.length}
          relevant={relevantPosts.length}
          toReview={toReviewCount}
          sent={sentCount}
          eventCounts={eventCounts}
          selectedEvent={selectedEvent}
          onSelectEvent={setSelectedEvent}
        />
      )}

      {!isLoading && !error && (hasSearched || posts.length > 0) && (
        <div className="toolbar">
          <p className="result-count">
            Showing {visiblePosts.length} {visiblePosts.length === 1 ? 'post' : 'posts'}
            {analysisState === 'analyzing' && ' · analyzing with AI…'}
            {approvedCount > 0 && ` · ${approvedCount} copied, not sent yet`}
          </p>
          <div className="filter-toggle" role="group" aria-label="Filter posts">
            <button
              type="button"
              className={filter === 'relevant' ? 'active' : ''}
              onClick={() => setFilter('relevant')}
            >
              Relevant
            </button>
            <button type="button" className={filter === 'all' ? 'active' : ''} onClick={() => setFilter('all')}>
              All
            </button>
          </div>
        </div>
      )}

      <section className="results">
        {visiblePosts.map((post) => (
          <PostCard
            key={post.id}
            post={post}
            analysis={analyses[post.id]}
            analysisState={analysisState}
            status={statuses[post.id] ?? null}
            contact={contacts[authorKey(post)] ?? null}
            replyProps={{
              draft: drafts[post.id] ?? '',
              onDraftChange: (text) => setDrafts((prev) => ({ ...prev, [post.id]: text })),
              onStatusChange: (status) => setStatuses((prev) => ({ ...prev, [post.id]: status })),
              onMarkSent: () => handleMarkSent(post),
              onUndoSent: () => handleUndoSent(post),
            }}
          />
        ))}
      </section>
    </main>
  )
}

export default App
