// PostCard.jsx — Displays a single post with author info, media, caption,
// optimistic like toggle, collapsible comments, delete modal, and Share API.

import { useState, useCallback, useRef, memo } from 'react'
import { useAuth } from '../context/AuthContext'
import CommentSection from './CommentSection'
import DeleteModal from './DeleteModal'
import axiosClient from '../api/axiosClient'

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Format a timestamp (unix seconds, ISO string, or Date) to relative time */
function timeAgo(timestamp) {
  if (!timestamp) return ''
  // Support both unix-second integers and ISO strings
  const date = typeof timestamp === 'number'
    ? new Date(timestamp * 1000)
    : new Date(timestamp)
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000)
  if (seconds < 60) return 'just now'
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`
  return `${Math.floor(seconds / 86400)}d ago`
}

/** Inject Cloudinary auto-quality / auto-format transforms */
function optimizeCloudinaryUrl(url) {
  if (!url || !url.includes('res.cloudinary.com')) return url
  const parts = url.split('/upload/')
  if (parts.length === 2) return `${parts[0]}/upload/q_auto,f_auto/${parts[1]}`
  return url
}

// ─── Toast notification ───────────────────────────────────────────────────────

function Toast({ message, visible }) {
  if (!visible) return null
  return (
    <div
      className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-2xl
                 bg-surface-card border border-surface-border shadow-2xl text-sm text-white
                 flex items-center gap-2 animate-slide-up"
    >
      <svg className="w-4 h-4 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
      </svg>
      {message}
    </div>
  )
}

// ─── PostCard ─────────────────────────────────────────────────────────────────

const PostCard = memo(function PostCard({ post, onDelete }) {
  const { currentUser } = useAuth()

  // ── Local state ────────────────────────────────────────────────────────────
  const [commentsOpen, setCommentsOpen] = useState(false)
  const [imageLoaded, setImageLoaded] = useState(false)

  // Delete modal
  const [deleteModalOpen, setDeleteModalOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)

  // Like — initialise from server data
  const [liked, setLiked] = useState(false)
  const [likesCount, setLikesCount] = useState(post.likes_count || 0)
  // Ref guard: prevents double-firing if the user clicks before the request resolves
  const likeInFlight = useRef(false)

  // Toast
  const [toast, setToast] = useState({ visible: false, message: '' })

  // Resolve the post's unique identifier (backend returns both `id` and `post_id`)
  const postId = post.post_id || String(post.id)

  const isOwner = currentUser?.uid === post.author_id

  const avatarUrl =
    post.author_avatar ||
    `https://api.dicebear.com/8.x/initials/svg?seed=${encodeURIComponent(post.author_username || 'U')}&backgroundColor=6270f1&textColor=ffffff`

  // ── Like (Optimistic UI with server confirmation) ──────────────────────────
  const handleLike = useCallback(async () => {
    // Hard guard: drop any click while a request is already in-flight
    if (likeInFlight.current || !currentUser) return
    likeInFlight.current = true

    // Optimistic update
    const prevLiked = liked
    const prevCount = likesCount
    setLiked(!liked)
    setLikesCount((c) => (liked ? Math.max(0, c - 1) : c + 1))

    try {
      const res = await axiosClient.post(`/api/posts/${postId}/like`)
      // Sync with authoritative server values
      setLiked(res.data.liked)
      setLikesCount(res.data.likes_count)
    } catch (err) {
      // Revert on failure
      setLiked(prevLiked)
      setLikesCount(prevCount)
      showToast('Failed to update like. Please try again.')
    } finally {
      likeInFlight.current = false
    }
  }, [liked, likesCount, postId, currentUser])

  // ── Delete ─────────────────────────────────────────────────────────────────
  const handleDeleteConfirm = async () => {
    setDeleting(true)
    try {
      await axiosClient.delete(`/api/posts/${postId}`)
      setDeleteModalOpen(false)
      onDelete(postId)
    } catch (err) {
      setDeleting(false)
      showToast('Failed to delete post: ' + err.message)
    }
  }

  // ── Share ──────────────────────────────────────────────────────────────────
  const handleShare = async () => {
    const caption = post.text_caption || post.caption || ''
    const shareUrl = `${window.location.origin}/post/${postId}`

    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Check this out',
          text: caption,
          url: shareUrl,
        })
      } catch {
        // User dismissed the share sheet — not an error
      }
    } else {
      // Fallback: copy link to clipboard
      try {
        await navigator.clipboard.writeText(shareUrl)
        showToast('Link copied to clipboard!')
      } catch {
        showToast('Could not copy link. Please copy it manually: ' + shareUrl)
      }
    }
  }

  // ── Toast helper ───────────────────────────────────────────────────────────
  const showToast = (message) => {
    setToast({ visible: true, message })
    setTimeout(() => setToast({ visible: false, message: '' }), 3000)
  }

  // ── Render caption (prefer text_caption, fall back to caption) ─────────────
  const displayCaption = post.text_caption || post.caption || ''
  // Prefer cloudinary_url → media_url → image_url
  const mediaUrl = post.cloudinary_url || post.media_url || post.image_url || ''

  return (
    <>
      <article className="card hover:border-surface-border/80 animate-slide-up">

        {/* ── Header ───────────────────────────────────────────────────────── */}
        <div className="flex items-center justify-between p-4 pb-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full overflow-hidden ring-2 ring-brand-600/30">
              <img src={avatarUrl} alt={post.author_username} className="w-full h-full object-cover" />
            </div>
            <div>
              <p className="font-semibold text-white text-sm leading-tight">
                {post.author_username || 'Anonymous'}
              </p>
              <p className="text-xs text-gray-500">
                {timeAgo(post.timestamp || post.created_at)}
              </p>
            </div>
          </div>

          {/* Delete button — author only */}
          {isOwner && (
            <button
              id={`delete-post-${postId}`}
              onClick={() => setDeleteModalOpen(true)}
              disabled={deleting}
              className="p-1.5 rounded-lg text-gray-500 hover:text-red-400 hover:bg-surface-hover
                         transition-colors duration-150 disabled:opacity-40"
              title="Delete post"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round"
                  d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16
                     19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456
                     0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11
                     0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32
                     0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" />
              </svg>
            </button>
          )}
        </div>

        {/* ── Caption ───────────────────────────────────────────────────────── */}
        {displayCaption && (
          <p className="px-4 pb-3 text-sm text-gray-200 leading-relaxed">{displayCaption}</p>
        )}

        {/* ── Tags ──────────────────────────────────────────────────────────── */}
        {post.tags && post.tags.length > 0 && (
          <div className="px-4 pb-3 flex flex-wrap gap-1.5">
            {post.tags.map((tag) => (
              <span key={tag} className="badge bg-brand-950 text-brand-300 border border-brand-800">
                #{tag}
              </span>
            ))}
          </div>
        )}

        {/* ── Media (Image or Video) ────────────────────────────────────────── */}
        {mediaUrl && (
          <div className="relative overflow-hidden mx-0 bg-black/20 flex items-center justify-center">
            {post.media_type === 'video' ? (
              <video
                src={mediaUrl}
                preload="metadata"
                controls
                className="w-full max-h-[500px] object-contain bg-black"
              />
            ) : (
              <>
                {!imageLoaded && <div className="skeleton w-full h-64" />}
                <img
                  src={optimizeCloudinaryUrl(mediaUrl)}
                  alt="Post media"
                  className={`w-full object-cover max-h-[500px] transition-opacity duration-300 ${
                    imageLoaded ? 'opacity-100' : 'opacity-0 absolute inset-0'
                  }`}
                  onLoad={() => setImageLoaded(true)}
                  loading="lazy"
                />
              </>
            )}
          </div>
        )}

        {/* ── Actions ───────────────────────────────────────────────────────── */}
        <div className="px-4 py-3 flex items-center gap-2">

          {/* Like button — optimistic toggle */}
          <button
            id={`like-btn-${postId}`}
            onClick={handleLike}
            disabled={likeInFlight.current || !currentUser}
            className={`flex items-center gap-1.5 text-sm font-medium px-3 py-1.5 rounded-xl
                        transition-all duration-200 active:scale-95 disabled:cursor-not-allowed
                        ${liked
                          ? 'text-red-400 bg-red-400/10'
                          : 'text-gray-400 hover:text-red-400 hover:bg-red-400/10'}`}
            title={currentUser ? (liked ? 'Unlike' : 'Like') : 'Sign in to like'}
          >
            <svg
              className={`w-5 h-5 transition-all duration-200 ${liked ? 'fill-current scale-110' : ''}`}
              fill={liked ? 'currentColor' : 'none'}
              stroke="currentColor"
              viewBox="0 0 24 24"
              strokeWidth={2}
            >
              <path strokeLinecap="round" strokeLinejoin="round"
                d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12Z" />
            </svg>
            {likesCount}
          </button>

          {/* Comment toggle */}
          <button
            id={`comment-btn-${postId}`}
            onClick={() => setCommentsOpen((o) => !o)}
            className={`flex items-center gap-1.5 text-sm font-medium px-3 py-1.5 rounded-xl
                        transition-all duration-200 active:scale-95
                        ${commentsOpen
                          ? 'text-brand-400 bg-brand-400/10'
                          : 'text-gray-400 hover:text-brand-400 hover:bg-brand-400/10'}`}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round"
                d="M8.625 9.75a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm0 0H8.25m4.125 0a.375.375 0 1 1-.75
                   0 .375.375 0 0 1 .75 0Zm0 0H12m4.125 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm0
                   0h-.375m-13.5 3.01c0 1.6 1.123 2.994 2.707 3.227 1.087.16 2.185.283 3.293.369V21l4.184
                   -4.183a1.14 1.14 0 0 1 .778-.332 48.294 48.294 0 0 0 5.83-.498c1.585-.233 2.708-1.626
                   2.708-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0 0 12 3c-2.392
                   0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018Z" />
            </svg>
            Comments
          </button>

          {/* Share button */}
          <button
            id={`share-btn-${postId}`}
            onClick={handleShare}
            className="flex items-center gap-1.5 text-sm font-medium px-3 py-1.5 rounded-xl
                       text-gray-400 hover:text-sky-400 hover:bg-sky-400/10
                       transition-all duration-200 active:scale-95 ml-auto"
            title="Share post"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round"
                d="M7.217 10.907a2.25 2.25 0 1 0 0 2.186m0-2.186c.18.324.283.696.283 1.093s-.103.77-.283
                   1.093m0-2.186 9.566-5.314m-9.566 7.5 9.566 5.314m0 0a2.25 2.25 0 1 0 3.935 2.186
                   2.25 2.25 0 0 0-3.935-2.186Zm0-12.814a2.25 2.25 0 1 0 3.933-2.185 2.25 2.25 0 0
                   0-3.933 2.185Z" />
            </svg>
            Share
          </button>
        </div>

        {/* ── Comments ──────────────────────────────────────────────────────── */}
        <div className="px-4 pb-4">
          <CommentSection postId={postId} visible={commentsOpen} />
        </div>
      </article>

      {/* ── Delete confirmation modal ────────────────────────────────────────── */}
      <DeleteModal
        open={deleteModalOpen}
        caption={displayCaption}
        deleting={deleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => !deleting && setDeleteModalOpen(false)}
      />

      {/* ── Toast notification ───────────────────────────────────────────────── */}
      <Toast message={toast.message} visible={toast.visible} />
    </>
  )
})

export default PostCard
