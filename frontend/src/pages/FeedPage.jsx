// FeedPage.jsx — Main social feed with infinite scroll, skeleton loading, and post creation

import { useEffect, useRef, useState } from 'react'
import Navbar from '../components/Navbar'
import PostCard from '../components/PostCard'
import PostSkeleton from '../components/PostSkeleton'
import CreatePostModal from '../components/CreatePostModal'
import { useFeed } from '../hooks/useFeed'
import { useAuth } from '../context/AuthContext'

export default function FeedPage() {
  const { currentUser } = useAuth()
  const { posts, loading, loadingMore, error, hasMore, fetchMore, likePost, prependPost, removePost } = useFeed()
  const [modalOpen, setModalOpen] = useState(false)
  const loaderRef = useRef(null)

  // Infinite scroll: trigger fetchMore when the sentinel div enters the viewport
  useEffect(() => {
    if (!loaderRef.current) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !loadingMore) {
          fetchMore()
        }
      },
      { threshold: 0.1 }
    )
    observer.observe(loaderRef.current)
    return () => observer.disconnect()
  }, [fetchMore, hasMore, loadingMore])

  const handlePostCreated = (newPost) => {
    // Augment the new post with the current user's display info for immediate render
    prependPost({
      ...newPost,
      author_username: currentUser?.displayName || 'You',
      author_avatar:   currentUser?.photoURL || '',
    })
  }

  return (
    <div className="min-h-screen bg-surface">
      <Navbar onCreatePost={() => setModalOpen(true)} />

      {/* Subtle background gradient */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-64
                        bg-brand-600/5 blur-[100px] rounded-full" />
      </div>

      <main className="max-w-2xl mx-auto px-4 pt-24 pb-16 relative">
        {/* Feed header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="font-display text-2xl font-bold text-white">Your Feed</h1>
            <p className="text-sm text-gray-500 mt-0.5">
              {loading ? 'Loading posts…' : `${posts.length} post${posts.length !== 1 ? 's' : ''}`}
            </p>
          </div>
          <button
            onClick={() => setModalOpen(true)}
            className="btn-primary text-sm"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            Post
          </button>
        </div>

        {/* Error state */}
        {error && !loading && (
          <div className="card p-6 text-center">
            <div className="w-12 h-12 rounded-full bg-red-900/20 flex items-center justify-center mx-auto mb-3">
              <svg className="w-6 h-6 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z" />
              </svg>
            </div>
            <p className="text-red-400 font-medium">Failed to load feed</p>
            <p className="text-gray-500 text-sm mt-1">{error}</p>
          </div>
        )}

        {/* Skeleton loading — 4 placeholder cards */}
        {loading && (
          <div className="space-y-4">
            {[1, 2, 3, 4].map((i) => <PostSkeleton key={i} />)}
          </div>
        )}

        {/* Feed posts */}
        {!loading && posts.length > 0 && (
          <div className="space-y-4">
            {posts.map((post) => (
              <PostCard
                key={post.post_id}
                post={post}
                onLike={likePost}
                onDelete={removePost}
              />
            ))}
          </div>
        )}

        {/* Empty state */}
        {!loading && !error && posts.length === 0 && (
          <div className="card p-12 text-center">
            <div className="w-16 h-16 rounded-full bg-brand-950 flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-brand-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="m2.25 15.75 5.159-5.159a2.25 2.25 0 0 1 3.182 0l5.159 5.159m-1.5-1.5 1.409-1.409a2.25 2.25 0 0 1 3.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 0 0 1.5-1.5V6a1.5 1.5 0 0 0-1.5-1.5H3.75A1.5 1.5 0 0 0 2.25 6v12a1.5 1.5 0 0 0 1.5 1.5Zm10.5-11.25h.008v.008h-.008V8.25Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Z" />
              </svg>
            </div>
            <h3 className="font-display font-bold text-xl text-white mb-2">No posts yet</h3>
            <p className="text-gray-500 mb-6">Be the first to share something with the community!</p>
            <button onClick={() => setModalOpen(true)} className="btn-primary mx-auto">
              Create First Post
            </button>
          </div>
        )}

        {/* Infinite scroll sentinel */}
        <div ref={loaderRef} className="h-4 mt-4" />

        {/* Loading more indicator */}
        {loadingMore && (
          <div className="flex justify-center py-6">
            <svg className="w-6 h-6 animate-spin text-brand-400" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
          </div>
        )}

        {/* End of feed */}
        {!hasMore && posts.length > 0 && !loading && (
          <p className="text-center text-sm text-gray-600 py-6">You've reached the end of the feed ✨</p>
        )}
      </main>

      <CreatePostModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onPostCreated={handlePostCreated}
      />
    </div>
  )
}
