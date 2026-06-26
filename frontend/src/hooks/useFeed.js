// useFeed.js
// Custom hook that fetches posts from the Go backend GET /api/feed
// and provides infinite-scroll pagination + optimistic like updates.

import { useState, useEffect, useCallback } from 'react'
import axiosClient from '../api/axiosClient'

export function useFeed() {
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState(null)
  const [hasMore, setHasMore] = useState(true)
  const [cursor, setCursor] = useState(null)

  // Fetch first page on mount
  const fetchFeed = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      // GET /api/feed is public — no auth token needed for reading the feed
      const res = await axiosClient.get('/api/feed')
      const fetchedPosts = res.data.posts || []
      setPosts(fetchedPosts)
      setHasMore(fetchedPosts.length === 10)
      if (fetchedPosts.length > 0) {
        setCursor(fetchedPosts[fetchedPosts.length - 1].timestamp)
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [])

  // Fetch next page (infinite scroll)
  const fetchMore = useCallback(async () => {
    if (loadingMore || !hasMore || !cursor) return
    setLoadingMore(true)
    try {
      const res = await axiosClient.get(`/api/feed?cursor=${encodeURIComponent(cursor)}`)
      const newPosts = res.data.posts || []
      setPosts((prev) => [...prev, ...newPosts])
      setHasMore(newPosts.length === 10)
      if (newPosts.length > 0) {
        setCursor(newPosts[newPosts.length - 1].timestamp)
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setLoadingMore(false)
    }
  }, [cursor, hasMore, loadingMore])

  // Optimistic like — update local count instantly, then call Go API
  const likePost = useCallback(async (postId) => {
    setPosts((prev) =>
      prev.map((p) =>
        p.post_id === postId ? { ...p, likes_count: p.likes_count + 1 } : p
      )
    )
    try {
      await axiosClient.post(`/api/posts/${postId}/like`)
    } catch (err) {
      // Revert optimistic update on failure
      setPosts((prev) =>
        prev.map((p) =>
          p.post_id === postId ? { ...p, likes_count: Math.max(0, p.likes_count - 1) } : p
        )
      )
      alert(err.message || 'Failed to like post')
    }
  }, [])

  // Prepend a newly created post to the feed without a refetch
  const prependPost = useCallback((post) => {
    setPosts((prev) => [post, ...prev])
  }, [])

  // Remove a deleted post from the feed
  const removePost = useCallback((postId) => {
    setPosts((prev) => prev.filter((p) => p.post_id !== postId))
  }, [])

  useEffect(() => {
    fetchFeed()
  }, [fetchFeed])

  return {
    posts,
    loading,
    loadingMore,
    error,
    hasMore,
    fetchMore,
    likePost,
    prependPost,
    removePost,
    refetch: fetchFeed,
  }
}
