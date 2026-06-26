// useUpload.js
// Custom hook for uploading files directly to Firebase Cloud Storage.
//
// ─── Media Upload Flow ────────────────────────────────────────────────────────
// 1. User picks an image in CreatePostModal
// 2. useUpload.uploadFile() uploads bytes directly to Firebase Storage
//    (Go backend is NOT involved in this step — reduces load on the server)
// 3. After upload, getDownloadURL() returns a public URL
// 4. CreatePostModal sends { text_caption, image_url } to Go POST /api/posts
// 5. Go saves the post document with the URL to Firestore
// ─────────────────────────────────────────────────────────────────────────────

import { useState } from 'react'
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage'
import { storage, auth } from '../firebase'

export function useUpload() {
  const [progress, setProgress] = useState(0) // 0–100
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState(null)

  /**
   * Uploads a File object to Firebase Storage under `posts/<uid>/<timestamp>_<filename>`.
   * @param {File} file - The image file to upload
   * @returns {Promise<string>} - The public download URL
   */
  const uploadFile = (file) => {
    return new Promise((resolve, reject) => {
      const uid = auth.currentUser?.uid || 'anonymous'
      
      // Generate client-side UUID for the filename
      const uuid = typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
            const r = (Math.random() * 16) | 0;
            const v = c === 'x' ? r : (r & 0x3) | 0x8;
            return v.toString(16);
          })
      
      const uuidFilename = `${uuid}_${file.name}`
      const storageRef = ref(storage, `posts/${uid}/${uuidFilename}`)

      setUploading(true)
      setProgress(0)
      setError(null)

      console.log(`Starting resumable upload to Firebase Storage at path: ${storageRef.fullPath}`)
      const uploadTask = uploadBytesResumable(storageRef, file)

      uploadTask.on(
        'state_changed',
        (snapshot) => {
          const pct = Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100)
          console.log(`Upload progress: ${pct}% (${snapshot.bytesTransferred}/${snapshot.totalBytes} bytes)`)
          setProgress(pct)
        },
        (err) => {
          console.error('Firebase Storage upload failed:', err)
          setError(err.message)
          setUploading(false)
          reject(err)
        },
        async () => {
          try {
            console.log('Upload complete, retrieving getDownloadURL()...')
            const url = await getDownloadURL(uploadTask.snapshot.ref)
            console.log('Download URL retrieved successfully:', url)
            setUploading(false)
            resolve(url)
          } catch (err) {
            console.error('Retrieving download URL failed:', err)
            setError(err.message)
            setUploading(false)
            reject(err)
          }
        }
      )
    })
  }

  return { uploadFile, progress, uploading, error }
}
