// CreatePostModal.jsx — Modal for creating a new post
//
// ─── Media Upload Flow ────────────────────────────────────────────────────────
// 1. User picks an image → preview shown locally with FileReader
// 2. On submit: useUpload.uploadFile() pushes file to Firebase Cloud Storage
// 3. After upload: getDownloadURL() gives us a public URL
// 4. POST /api/posts sends { text_caption, image_url } to Go backend
// 5. Go saves the Firestore document and returns { post_id }
// 6. The new post is prepended to the feed via onPostCreated callback
// ─────────────────────────────────────────────────────────────────────────────

import { useState, useRef } from 'react'
import { useUpload } from '../hooks/useUpload'
import axiosClient from '../api/axiosClient'

export default function CreatePostModal({ isOpen, onClose, onPostCreated }) {
  const [caption, setCaption] = useState('')
  const [tags, setTags] = useState('')
  const [imageFile, setImageFile] = useState(null)
  const [imagePreview, setImagePreview] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState(null)
  const fileInputRef = useRef(null)
  const { uploadFile, progress, uploading } = useUpload()

  const resetForm = () => {
    setCaption('')
    setTags('')
    setImageFile(null)
    setImagePreview(null)
    setError(null)
  }

  const handleClose = () => {
    if (!submitting) {
      resetForm()
      onClose()
    }
  }

  const handleImageChange = (e) => {
    const file = e.target.files[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setError('Please select an image file.')
      return
    }
    if (file.size > 10 * 1024 * 1024) {
      setError('Image must be under 10 MB.')
      return
    }
    setError(null)
    setImageFile(file)
    // Show local preview immediately
    const reader = new FileReader()
    reader.onload = (ev) => setImagePreview(ev.target.result)
    reader.readAsDataURL(file)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!caption.trim() && !imageFile) {
      setError('Please add a caption or image.')
      return
    }
    setSubmitting(true)
    setError(null)

    try {
      let imageUrl = ''

      // Step 1: Upload image to Firebase Storage if one is selected
      if (imageFile) {
        imageUrl = await uploadFile(imageFile)
      }

      // Step 2: Parse tags from comma-separated input
      const tagList = tags
        .split(',')
        .map((t) => t.trim().replace(/^#/, ''))
        .filter(Boolean)

      // Step 3: POST { text_caption, image_url, tags } to Go backend
      const res = await axiosClient.post('/api/posts', {
        text_caption: caption.trim(),
        image_url:    imageUrl,
        tags:         tagList,
      })

      // Step 4: Build a local post object to prepend to the feed immediately
      const newPost = {
        post_id:         res.data.post_id,
        text_caption:    caption.trim(),
        image_url:       imageUrl,
        tags:            tagList,
        likes_count:     0,
        timestamp:       new Date().toISOString(),
      }
      onPostCreated(newPost)
      resetForm()
      onClose()
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  if (!isOpen) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 modal-overlay animate-fade-in"
      onClick={(e) => e.target === e.currentTarget && handleClose()}
    >
      <div className="card w-full max-w-lg animate-slide-up">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-surface-border">
          <h2 className="font-display font-bold text-lg text-white">Create Post</h2>
          <button
            onClick={handleClose}
            disabled={submitting}
            className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-surface-hover
                       transition-colors disabled:opacity-40"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {/* Caption */}
          <div>
            <label htmlFor="post-caption" className="block text-sm font-medium text-gray-300 mb-1.5">
              Caption
            </label>
            <textarea
              id="post-caption"
              rows={3}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="What's on your mind?"
              className="input resize-none"
              disabled={submitting}
            />
          </div>

          {/* Image upload */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1.5">
              Image <span className="text-gray-500 font-normal">(optional)</span>
            </label>
            <input
              ref={fileInputRef}
              type="file"
              id="post-image-input"
              accept="image/*"
              onChange={handleImageChange}
              className="hidden"
            />
            {imagePreview ? (
              <div className="relative rounded-xl overflow-hidden">
                <img src={imagePreview} alt="Preview" className="w-full max-h-64 object-cover" />
                <button
                  type="button"
                  onClick={() => { setImageFile(null); setImagePreview(null) }}
                  className="absolute top-2 right-2 p-1.5 bg-black/60 rounded-full
                             text-white hover:bg-black/80 transition-colors"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full h-36 rounded-xl border-2 border-dashed border-surface-border
                           flex flex-col items-center justify-center gap-2 text-gray-500
                           hover:border-brand-500 hover:text-brand-400 transition-colors duration-200"
              >
                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round"
                    d="m2.25 15.75 5.159-5.159a2.25 2.25 0 0 1 3.182 0l5.159 5.159m-1.5-1.5 1.409-1.409a2.25 2.25 0 0 1 3.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 0 0 1.5-1.5V6a1.5 1.5 0 0 0-1.5-1.5H3.75A1.5 1.5 0 0 0 2.25 6v12a1.5 1.5 0 0 0 1.5 1.5Zm10.5-11.25h.008v.008h-.008V8.25Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Z" />
                </svg>
                <span className="text-sm">Click to upload image</span>
                <span className="text-xs">PNG, JPG, GIF up to 10MB</span>
              </button>
            )}
          </div>

          {/* Upload progress */}
          {uploading && (
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs text-gray-400">
                <span>Uploading to Firebase Storage…</span>
                <span>{progress}%</span>
              </div>
              <div className="w-full h-1.5 bg-surface-hover rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-brand rounded-full transition-all duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}

          {/* Tags */}
          <div>
            <label htmlFor="post-tags" className="block text-sm font-medium text-gray-300 mb-1.5">
              Tags <span className="text-gray-500 font-normal">(comma separated)</span>
            </label>
            <input
              id="post-tags"
              type="text"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="college, campus, events"
              className="input"
              disabled={submitting}
            />
          </div>

          {/* Error */}
          {error && (
            <div className="p-3 bg-red-900/20 border border-red-800 rounded-xl">
              <p className="text-sm text-red-400">{error}</p>
            </div>
          )}

          {/* Submit */}
          <div className="flex gap-3 pt-1">
            <button type="button" onClick={handleClose} disabled={submitting} className="btn-ghost flex-1">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="btn-primary flex-1">
              {submitting ? (
                <>
                  <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  {uploading ? `Uploading ${progress}%` : 'Saving…'}
                </>
              ) : (
                'Share Post'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
