// firebase.js
// Initializes the Firebase client-side SDK.
// Uses environment variables (VITE_ prefix) so Vite bundles them safely.
//
// Go backend connection:
//   - auth  → React calls auth.currentUser.getIdToken() to get Bearer token
//             sent to every Go API request via the Axios interceptor.
//   - storage → React uploads images directly here; the URL goes to Go's POST /api/posts.

import { initializeApp } from 'firebase/app'
import { getAuth, GoogleAuthProvider } from 'firebase/auth'
import { getStorage } from 'firebase/storage'

// ──────────────────────────────────────────────────────────────────────────────
// REQUIRED: Fill in your Firebase project config.
// Get this from: Firebase Console → Project Settings → Your Apps → Web app
// ──────────────────────────────────────────────────────────────────────────────
const firebaseConfig = {
  apiKey:            import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain:        import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId:         import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket:     import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId:             import.meta.env.VITE_FIREBASE_APP_ID,
}

const app = initializeApp(firebaseConfig)

export const auth    = getAuth(app)
export const storage = getStorage(app)
export const googleProvider = new GoogleAuthProvider()

export default app
