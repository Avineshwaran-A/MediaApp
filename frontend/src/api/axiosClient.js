// axiosClient.js
// Creates an Axios instance pre-configured with the Go backend base URL.
//
// ─── Frontend → Go Connection ────────────────────────────────────────────────
// Every protected request needs:   Authorization: Bearer <Firebase ID Token>
//
// The request interceptor below automatically:
//   1. Gets the currently signed-in Firebase user
//   2. Calls user.getIdToken() to retrieve a fresh (or cached) JWT
//   3. Attaches it as a Bearer token to every outgoing request
//
// On the Go side, middleware/auth.go strips and verifies this token using
// the Firebase Admin SDK, then injects uid/email into the Gin context.
// ─────────────────────────────────────────────────────────────────────────────

import axios from 'axios'
import { auth } from '../firebase'

const axiosClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080',
  headers: {
    'Content-Type': 'application/json',
  },
})

// Request interceptor: attach Firebase Bearer token to every request
axiosClient.interceptors.request.use(
  async (config) => {
    const user = auth.currentUser
    if (user) {
      // getIdToken(false) returns cached token unless expired; (true) forces refresh
      const token = await user.getIdToken(false)
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

// Response interceptor: surface error messages from the Go API
axiosClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const message =
      error.response?.data?.error ||
      error.response?.data?.message ||
      error.message ||
      'An unexpected error occurred'
    return Promise.reject(new Error(message))
  }
)

export default axiosClient
