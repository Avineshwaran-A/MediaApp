// PostCard.jsx — Displays a single post with author info, image, caption, likes, and comments

import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import CommentSection from './CommentSection'
import axiosClient from '../api/axiosClient'

// Format timestamp to relative time (e.g., "2 hours ago")
function timeAgo(timestamp) {
  if (!timestamp) return ''
  const date = new Date(timestamp)
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000)
  if (seconds < 60) return 'just now'
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`
  return `${Math.floor(seconds / 86400)}d ago`
}

// Helper to inject Cloudinary optimization parameters
function optimizeCloudinaryUrl(url) {
  if (!url || !url.includes('res.cloudinary.com')) return url
  // Split URL at '/upload/' to insert transforms
  const parts = url.split('/upload/')
  if (parts.length === 2) {
    return `${parts[0]}/upload/q_auto,f_auto/${parts[1]}`
  }
  return url
}

export default function PostCard({ post, onLike, onDelete }) {
  const { currentUser } = useAuth()
  const [commentsOpen, setCommentsOpen] = useState(false)
  const [imageLoaded, setImageLoaded] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [liked, setLiked] = useState(false)

  const isOwner = currentUser?.uid === post.author_id

  const avatarUrl =
    post.author_avatar ||
    `https://api.dicebear.com/8.x/initials/svg?seed=${encodeURIComponent(post.author_username || 'U')}&backgroundColor=6270f1&textColor=ffffff`

  const handleLike = async () => {
    if (liked) return // prevent double-liking without unlike support
    setLiked(true)
    onLike(post.post_id)
  }

  const handleDelete = async () => {
    if (!window.confirm('Delete this post?')) return
    setDeleting(true)
    try {
      // DELETE /api/posts/:id — Go backend checks author_id == uid
      await axiosClient.delete(`/api/posts/${post.post_id}`)
      onDelete(post.post_id)
    } catch (err) {
      alert('Failed to delete post: ' + err.message)
      setDeleting(false)
    }
  }

  return (
    <article className="card hover:border-surface-border/80 animate-slide-up">
      {/* ── Header ─────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between p-4 pb-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full overflow-hidden ring-2 ring-brand-600/30">
            <img src={avatarUrl} alt={post.author_username} className="w-full h-full object-cover" />
          </div>
          <div>
            <p className="font-semibold text-white text-sm leading-tight">
              {post.author_username || 'Anonymous'}
            </p>
            <p className="text-xs text-gray-500">{timeAgo(post.timestamp)}</p>
          </div>
        </div>

        {isOwner && (
          <button
            id={`delete-post-${post.post_id}`}
            onClick={handleDelete}
            disabled={deleting}
            className="p-1.5 rounded-lg text-gray-500 hover:text-red-400 hover:bg-surface-hover
                       transition-colors duration-150 disabled:opacity-40"
            title="Delete post"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" />
            </svg>
          </button>
        )}
      </div>

      {/* ── Caption ─────────────────────────────────────────────────────── */}
      {post.text_caption && (
        <p className="px-4 pb-3 text-sm text-gray-200 leading-relaxed">{post.text_caption}</p>
      )}

      {/* ── Tags ────────────────────────────────────────────────────────── */}
      {post.tags && post.tags.length > 0 && (
        <div className="px-4 pb-3 flex flex-wrap gap-1.5">
          {post.tags.map((tag) => (
            <span key={tag} className="badge bg-brand-950 text-brand-300 border border-brand-800">
              #{tag}
            </span>
          ))}
        </div>
      )}

      {/* ── Media (Image or Video) ───────────────────────────────────────── */}
      {(post.media_url || post.image_url) && (
        <div className="relative overflow-hidden mx-0 bg-black/20 flex items-center justify-center">
          {post.media_type === 'video' ? (
            <video
              src={post.media_url || post.image_url}
              preload="metadata"
              controls
              className="w-full max-h-[500px] object-contain bg-black"
            />
          ) : (
            <>
              {!imageLoaded && <div className="skeleton w-full h-64" />}
              <img
                src={optimizeCloudinaryUrl(post.media_url || post.image_url)}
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

      {/* ── Actions ─────────────────────────────────────────────────────── */}
      <div className="px-4 py-3 flex items-center gap-4">
        {/* Like button */}
        <button
          id={`like-btn-${post.post_id}`}
          onClick={handleLike}
          className={`flex items-center gap-1.5 text-sm font-medium px-3 py-1.5 rounded-xl
                      transition-all duration-200 active:scale-95
                      ${liked
                        ? 'text-red-400 bg-red-400/10'
                        : 'text-gray-400 hover:text-red-400 hover:bg-red-400/10'}`}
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
          {post.likes_count || 0}
        </button>

        {/* Comment toggle */}
        <button
          id={`comment-btn-${post.post_id}`}
          onClick={() => setCommentsOpen((o) => !o)}
          className={`flex items-center gap-1.5 text-sm font-medium px-3 py-1.5 rounded-xl
                      transition-all duration-200 active:scale-95
                      ${commentsOpen
                        ? 'text-brand-400 bg-brand-400/10'
                        : 'text-gray-400 hover:text-brand-400 hover:bg-brand-400/10'}`}
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round"
              d="M8.625 9.75a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm0 0H8.25m4.125 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm0 0H12m4.125 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm0 0h-.375m-13.5 3.01c0 1.6 1.123 2.994 2.707 3.227 1.087.16 2.185.283 3.293.369V21l4.184-4.183a1.14 1.14 0 0 1 .778-.332 48.294 48.294 0 0 0 5.83-.498c1.585-.233 2.708-1.626 2.708-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0 0 12 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018Z" />
          </svg>
          Comments
        </button>
      </div>

      {/* ── Comments ─────────────────────────────────────────────────────── */}
      <div className="px-4 pb-4">
        <CommentSection postId={post.post_id} visible={commentsOpen} />
      </div>
    </article>
  )
}
