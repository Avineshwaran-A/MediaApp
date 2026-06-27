// CommentSection.jsx — Expandable comment thread for a post

import { useState, useEffect } from 'react'
import axiosClient from '../api/axiosClient'
import { useAuth } from '../context/AuthContext'

export default function CommentSection({ postId, visible }) {
  const { currentUser } = useAuth()
  const [comments, setComments] = useState([])
  const [loading, setLoading] = useState(false)
  const [newComment, setNewComment] = useState('')
  const [submitting, setSubmitting] = useState(false)
  // Inline error — no blocking alert() dialogs
  const [submitError, setSubmitError] = useState(null)

  useEffect(() => {
    if (!visible) return
    const fetchComments = async () => {
      setLoading(true)
      try {
        // GET /api/posts/:id/comments — public endpoint
        const res = await axiosClient.get(`/api/posts/${postId}/comments`)
        setComments(res.data.comments || [])
      } catch {
        // Silently fail — show empty state
      } finally {
        setLoading(false)
      }
    }
    fetchComments()
  }, [postId, visible])

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!newComment.trim() || submitting) return
    setSubmitting(true)
    setSubmitError(null)
    try {
      // POST /api/posts/:id/comments — protected, requires Bearer token
      const res = await axiosClient.post(`/api/posts/${postId}/comments`, {
        text_content: newComment.trim(),
      })
      const optimisticComment = {
        comment_id: res.data.comment_id || String(res.data.id),
        author_name: currentUser?.displayName || 'You',
        // Handle both field name variants from the backend
        text_content: res.data.text_content || res.data.text || newComment.trim(),
        timestamp: new Date().toISOString(),
      }
      setComments((prev) => [...prev, optimisticComment])
      setNewComment('')
    } catch (err) {
      setSubmitError(err.message || 'Failed to post comment. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  if (!visible) return null

  return (
    <div className="border-t border-surface-border pt-4 mt-2 space-y-3 animate-fade-in">
      {loading ? (
        <div className="space-y-2">
          {[1, 2].map((i) => (
            <div key={i} className="flex gap-2">
              <div className="skeleton w-7 h-7 rounded-full flex-shrink-0" />
              <div className="skeleton flex-1 h-12 rounded-xl" />
            </div>
          ))}
        </div>
      ) : comments.length === 0 ? (
        <p className="text-center text-sm text-gray-500 py-2">No comments yet. Be the first!</p>
      ) : (
        <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
          {comments.map((comment) => (
            <div key={comment.comment_id || comment.id} className="flex gap-2.5">
              <div className="w-7 h-7 rounded-full bg-brand-700 flex items-center justify-center
                              text-xs font-bold text-white flex-shrink-0 uppercase">
                {(comment.author_name?.[0] || '?')}
              </div>
              <div className="bg-surface-hover rounded-2xl px-3 py-2 flex-1">
                <span className="text-xs font-semibold text-brand-400 mr-1.5">
                  {comment.author_name || 'User'}
                </span>
                <span className="text-sm text-gray-300">
                  {comment.text_content || comment.text}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Inline error message — replaces disruptive alert() */}
      {submitError && (
        <p className="text-xs text-red-400 px-1">{submitError}</p>
      )}

      {/* Comment input */}
      {currentUser && (
        <form onSubmit={handleSubmit} className="flex gap-2 mt-3">
          <div className="w-7 h-7 rounded-full overflow-hidden flex-shrink-0 mt-0.5">
            <img
              src={currentUser.photoURL ||
                `https://api.dicebear.com/8.x/initials/svg?seed=${encodeURIComponent(currentUser.displayName || 'U')}&backgroundColor=6270f1&textColor=ffffff`}
              alt="You"
              className="w-full h-full object-cover"
            />
          </div>
          <input
            id={`comment-input-${postId}`}
            type="text"
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            placeholder="Add a comment…"
            className="input text-sm py-2 flex-1"
            disabled={submitting}
          />
          <button
            type="submit"
            disabled={!newComment.trim() || submitting}
            className="btn-primary text-sm px-3 py-2"
          >
            {submitting ? (
              <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
            ) : (
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 12 3.269 3.125A59.769 59.769 0 0 1 21.485 12 59.768 59.768 0 0 1 3.27 20.875L5.999 12Zm0 0h7.5" />
              </svg>
            )}
          </button>
        </form>
      )}
    </div>
  )
}
