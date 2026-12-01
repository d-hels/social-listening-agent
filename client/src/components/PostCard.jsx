import { LIFE_EVENT_LABELS } from '../lifeEvents.js'
import ReplyBox from './ReplyBox.jsx'

// Shows one post found by the search: who wrote it, what they said,
// the AI's read on it, and the suggested reply.

function formatDate(isoString) {
  return new Date(isoString).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  })
}

// `replyProps` is everything only the ReplyBox needs.
function PostCard({ post, analysis, analysisState, status, contact, replyProps }) {
  const hasReply = contact || (analysis && analysis.relevance !== 'low' && analysis.reply)
  const cardState = contact ? 'contacted' : status

  return (
    <article className={`post-card ${cardState ? `post-${cardState}` : ''}`}>
      <header className="post-header">
        {post.author.avatar ? (
          <img className="avatar" src={post.author.avatar} alt="" />
        ) : (
          <div className="avatar avatar-placeholder" />
        )}
        <div>
          <a className="author-name" href={post.author.profileUrl} target="_blank" rel="noreferrer">
            {post.author.name}
          </a>
          <div className="post-meta">
            @{post.author.handle} · {formatDate(post.createdAt)}
            {post.isReply && ' · reply'}
          </div>
        </div>
        <span className="platform">{post.platform}</span>
      </header>

      <p className="post-text">{post.text}</p>

      <footer className="post-footer">
        <div className="matched">
          {post.matchedKeywords.map((k) => (
            <span key={k} className="tag">{k}</span>
          ))}
        </div>
        <a href={post.url} target="_blank" rel="noreferrer">View post ↗</a>
      </footer>

      {analysisState === 'analyzing' && !analysis && <p className="analysis-pending">Analyzing…</p>}

      {analysis && (
        <div className="analysis">
          <div className="analysis-badges">
            <span className={`badge badge-${analysis.relevance}`}>{analysis.relevance} relevance</span>
            <span className="badge">{LIFE_EVENT_LABELS[analysis.lifeEvent]}</span>
            {analysis.outsideUS && <span className="badge">Outside US</span>}
            {analysis.sensitive && <span className="badge badge-sensitive">Sensitive</span>}
          </div>
          <p className="analysis-reason">{analysis.reason}</p>
        </div>
      )}

      {hasReply && (
        <ReplyBox post={post} status={status} contact={contact} {...replyProps} />
      )}
    </article>
  )
}

export default PostCard
