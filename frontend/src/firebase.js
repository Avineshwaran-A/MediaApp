// firebase.js
// Initializes the Firebase client-side SDK for Authentication only.
// Uses environment variables (VITE_ prefix) so Vite bundles them safely.
//
// Go backend connection:
//   - auth  → React calls auth.currentUser.getIdToken() to get Bearer token
//             sent to every Go API request via the Axios interceptor.
//
// Media uploads go directly to Cloudinary (not Firebase Storage).

import { initializeApp } from 'firebase/app'
import { getAuth, GoogleAuthProvider } from 'firebase/auth'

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
export const googleProvider = new GoogleAuthProvider()

export default app
