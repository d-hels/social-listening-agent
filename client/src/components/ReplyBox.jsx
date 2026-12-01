import { useState } from 'react'

// The suggested reply for one post. The reviewer can edit it, then copy it and
// open the post (to send it themselves), or dismiss the post. Once they have
// really sent it, "Mark as sent" remembers that this person was contacted.
// Nothing is ever sent from this app.

function ReplyBox({
  post,
  draft,
  status,
  contact,
  onDraftChange,
  onStatusChange,
  onMarkSent,
  onUndoSent,
}) {
  const [copied, setCopied] = useState(false)

  async function handleApprove() {
    await navigator.clipboard.writeText(draft)
    setCopied(true)
    onStatusChange('approved')
    // Open the original post so the person can paste and send the reply there.
    window.open(post.url, '_blank', 'noopener')
  }

  if (contact) {
    const date = new Date(contact.contactedAt).toLocaleDateString(undefined, { dateStyle: 'medium' })
    const sentHere = contact.postId === post.id
    return (
      <div className="reply-box reply-contacted">
        {sentHere ? `Reply sent on ${date}.` : `You already contacted this person on ${date}, about another post.`}
        {sentHere && (
          <button type="button" className="link-button" onClick={onUndoSent}>
            Undo
          </button>
        )}
      </div>
    )
  }

  if (status === 'dismissed') {
    return (
      <div className="reply-box reply-dismissed">
        Dismissed.
        <button type="button" className="link-button" onClick={() => onStatusChange(null)}>
          Undo
        </button>
      </div>
    )
  }

  return (
    <div className="reply-box">
      <label className="reply-label" htmlFor={`reply-${post.id}`}>
        Suggested reply (edit before sending)
      </label>
      <textarea
        id={`reply-${post.id}`}
        value={draft}
        onChange={(e) => onDraftChange(e.target.value)}
        rows={3}
      />
      <div className="reply-actions">
        {status === 'approved' && (
          <span className="approved-note">
            {copied ? 'Copied. Paste it into the reply on Bluesky and send it there.' : 'Copied earlier. Did you send it?'}
          </span>
        )}
        <button type="button" className="secondary-button" onClick={() => onStatusChange('dismissed')}>
          Dismiss
        </button>
        {status === 'approved' && (
          <button type="button" className="secondary-button" onClick={onMarkSent} disabled={!draft.trim()}>
            Mark as sent
          </button>
        )}
        <button type="button" className="primary-button" onClick={handleApprove} disabled={!draft.trim()}>
          Copy &amp; open post
        </button>
      </div>
    </div>
  )
}

export default ReplyBox
