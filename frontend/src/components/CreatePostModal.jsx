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
import axios from 'axios'
import axiosClient from '../api/axiosClient'

export default function CreatePostModal({ isOpen, onClose, onPostCreated }) {
  const [caption, setCaption] = useState('')
  const [tags, setTags] = useState('')
  const [mediaFile, setMediaFile] = useState(null)
  const [mediaPreview, setMediaPreview] = useState(null)
  const [mediaType, setMediaType] = useState('') // 'image' or 'video'
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState(null)
  const [progress, setProgress] = useState(0)
  const [uploading, setUploading] = useState(false)
  const fileInputRef = useRef(null)

  const resetForm = () => {
    setCaption('')
    setTags('')
    setMediaFile(null)
    setMediaPreview(null)
    setMediaType('')
    setError(null)
    setProgress(0)
    setUploading(false)
  }

  const handleClose = () => {
    if (!submitting) {
      resetForm()
      onClose()
    }
  }

  const handleFileChange = (e) => {
    const file = e.target.files[0]
    if (!file) return

    const isImage = file.type.startsWith('image/')
    const isVideo = file.type.startsWith('video/') || file.name.endsWith('.mp4')

    if (!isImage && !isVideo) {
      setError('Please select a valid image (JPEG, PNG, WebP) or video (MP4) file.')
      return
    }

    if (isImage) {
      setError(null)
      setMediaFile(file)
      setMediaType('image')
      const reader = new FileReader()
      reader.onload = (ev) => setMediaPreview(ev.target.result)
      reader.readAsDataURL(file)
    } else if (isVideo) {
      if (file.size > 50 * 1024 * 1024) {
        setError('Video must be under 50 MB.')
        return
      }
      setError(null)
      setMediaFile(file)
      setMediaType('video')
      const objectUrl = URL.createObjectURL(file)
      setMediaPreview(objectUrl)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!caption.trim() && !mediaFile) {
      setError('Please add a caption or media file.')
      return
    }
    setSubmitting(true)
    setError(null)

    try {
      let uploadUrl = ''
      let mediaTypeDetected = mediaType

      if (mediaFile) {
        setUploading(true)
        setProgress(0)

        // Step 1: Request upload signature from Go backend
        console.log('Requesting secure Cloudinary upload signature from backend...')
        const sigRes = await axiosClient.get('/api/cloudinary/signature')
        const { signature, timestamp, api_key, cloud_name } = sigRes.data

        // Step 2: Upload media directly to Cloudinary
        console.log('Uploading media directly to Cloudinary...')
        const formData = new FormData()
        formData.append('file', mediaFile)
        formData.append('signature', signature)
        formData.append('timestamp', timestamp)
        formData.append('api_key', api_key)

        const uploadRes = await axios.post(
          `https://api.cloudinary.com/v1_1/${cloud_name}/auto/upload`,
          formData,
          {
            headers: {
              'Content-Type': 'multipart/form-data',
            },
            onUploadProgress: (progressEvent) => {
              if (progressEvent.total) {
                const percentCompleted = Math.round(
                  (progressEvent.loaded * 100) / progressEvent.total
                )
                setProgress(percentCompleted)
              }
            },
          }
        )

        uploadUrl = uploadRes.data.secure_url
        if (uploadRes.data.resource_type) {
          mediaTypeDetected = uploadRes.data.resource_type
        }
        setUploading(false)
        console.log('Cloudinary upload succeeded. Media URL:', uploadUrl)
      }

      // Step 3: Parse tags
      const tagList = tags
        .split(',')
        .map((t) => t.trim().replace(/^#/, ''))
        .filter(Boolean)

      // Step 4: POST metadata to Go backend
      console.log('Synchronizing post metadata with Go backend...', {
        text_caption: caption.trim(),
        secure_url:   uploadUrl,
        media_type:   mediaTypeDetected,
        tags:         tagList,
      })
      const res = await axiosClient.post('/api/posts', {
        text_caption: caption.trim(),
        secure_url:   uploadUrl,
        media_type:   mediaTypeDetected,
        tags:         tagList,
      })
      console.log('Go backend post creation response:', res.data)

      // Step 5: Prepend new post locally
      const newPost = {
        post_id:         res.data.post_id,
        text_caption:    caption.trim(),
        media_url:       uploadUrl,
        media_type:      mediaTypeDetected,
        image_url:       mediaTypeDetected === 'image' ? uploadUrl : '',
        tags:            tagList,
        likes_count:     0,
        timestamp:       new Date().toISOString(),
      }
      onPostCreated(newPost)
      resetForm()
      onClose()
    } catch (err) {
      console.error('Error in post creation pipeline:', err)
      setError(err.message)
    } finally {
      setUploading(false)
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

          {/* Media upload */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1.5">
              Media <span className="text-gray-500 font-normal">(optional)</span>
            </label>
            <input
              ref={fileInputRef}
              type="file"
              id="post-media-input"
              accept="image/jpeg,image/png,image/webp,video/mp4"
              onChange={handleFileChange}
              className="hidden"
            />
            {mediaPreview ? (
              <div className="relative rounded-xl overflow-hidden bg-black flex items-center justify-center max-h-64">
                {mediaType === 'video' ? (
                  <video src={mediaPreview} controls className="w-full max-h-64 object-contain" />
                ) : (
                  <img src={mediaPreview} alt="Preview" className="w-full max-h-64 object-contain" />
                )}
                <button
                  type="button"
                  onClick={() => { setMediaFile(null); setMediaPreview(null); setMediaType('') }}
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
                <span className="text-sm">Click to upload image or video</span>
                <span className="text-xs">JPEG, PNG, WEBP up to 10MB or MP4 up to 15MB</span>
              </button>
            )}
          </div>

          {/* Upload progress */}
          {uploading && (
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs text-gray-400">
                <span>Uploading to Cloudinary…</span>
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
