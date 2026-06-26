// ProfilePage.jsx — User profile showing stats and their own posts

import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import Navbar from '../components/Navbar'
import PostCard from '../components/PostCard'
import PostSkeleton from '../components/PostSkeleton'
import CreatePostModal from '../components/CreatePostModal'
import axiosClient from '../api/axiosClient'

export default function ProfilePage() {
  const { currentUser } = useAuth()
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [profile, setProfile] = useState(null)

  const avatarUrl =
    currentUser?.photoURL ||
    `https://api.dicebear.com/8.x/initials/svg?seed=${encodeURIComponent(currentUser?.displayName || 'U')}&backgroundColor=6270f1&textColor=ffffff`

  useEffect(() => {
    const fetchProfileData = async () => {
      setLoading(true)
      try {
        // Fetch user profile from Go backend (GET /api/users/me)
        const profileRes = await axiosClient.get('/api/users/me')
        setProfile(profileRes.data)

        // Fetch all posts and filter by current user (client-side for simplicity)
        // In production, add GET /api/users/:uid/posts to the Go backend.
        const feedRes = await axiosClient.get('/api/feed')
        const myPosts = (feedRes.data.posts || []).filter(
          (p) => p.author_id === currentUser?.uid
        )
        setPosts(myPosts)
      } catch {
        // Silently handle — user might not have Firestore profile yet
      } finally {
        setLoading(false)
      }
    }
    if (currentUser) fetchProfileData()
  }, [currentUser])

  const handleLike = (postId) => {
    setPosts((prev) =>
      prev.map((p) => p.post_id === postId ? { ...p, likes_count: p.likes_count + 1 } : p)
    )
    axiosClient.post(`/api/posts/${postId}/like`).catch((err) => {
      setPosts((prev) =>
        prev.map((p) => p.post_id === postId ? { ...p, likes_count: Math.max(0, p.likes_count - 1) } : p)
      )
      alert(err.message || 'Failed to like post')
    })
  }

  const handleDelete = (postId) => {
    setPosts((prev) => prev.filter((p) => p.post_id !== postId))
  }

  const handlePostCreated = (newPost) => {
    setPosts((prev) => [{
      ...newPost,
      author_username: currentUser?.displayName || 'You',
      author_avatar: currentUser?.photoURL || '',
    }, ...prev])
  }

  return (
    <div className="min-h-screen bg-surface">
      <Navbar onCreatePost={() => setModalOpen(true)} />

      <main className="max-w-2xl mx-auto px-4 pt-24 pb-16">
        {/* Profile Header Card */}
        <div className="card p-6 mb-6">
          <div className="flex items-start gap-4">
            {/* Avatar */}
            <div className="w-20 h-20 rounded-2xl overflow-hidden ring-4 ring-brand-600/30 flex-shrink-0">
              <img src={avatarUrl} alt="Profile" className="w-full h-full object-cover" />
            </div>

            <div className="flex-1 min-w-0">
              <h2 className="font-display text-xl font-bold text-white truncate">
                {currentUser?.displayName || profile?.username || 'User'}
              </h2>
              <p className="text-sm text-gray-500 truncate">{currentUser?.email}</p>
              {profile?.bio && (
                <p className="text-sm text-gray-300 mt-2 leading-relaxed">{profile.bio}</p>
              )}

              {/* Stats */}
              <div className="flex gap-4 mt-3">
                <div className="text-center">
                  <p className="font-bold text-white text-lg leading-tight">{posts.length}</p>
                  <p className="text-xs text-gray-500">Posts</p>
                </div>
                <div className="text-center">
                  <p className="font-bold text-white text-lg leading-tight">
                    {posts.reduce((acc, p) => acc + (p.likes_count || 0), 0)}
                  </p>
                  <p className="text-xs text-gray-500">Likes</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Posts Section */}
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display font-bold text-lg text-white">My Posts</h2>
          <Link to="/" className="btn-ghost text-sm">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18" />
            </svg>
            Back to Feed
          </Link>
        </div>

        {loading ? (
          <div className="space-y-4">
            {[1, 2].map((i) => <PostSkeleton key={i} />)}
          </div>
        ) : posts.length === 0 ? (
          <div className="card p-10 text-center">
            <p className="text-gray-500 mb-4">You haven't posted anything yet.</p>
            <button onClick={() => setModalOpen(true)} className="btn-primary mx-auto">
              Create Your First Post
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {posts.map((post) => (
              <PostCard
                key={post.post_id}
                post={post}
                onLike={handleLike}
                onDelete={handleDelete}
              />
            ))}
          </div>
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
