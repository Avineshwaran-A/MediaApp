// AuthContext.jsx
// Provides Firebase Auth state to the entire React component tree.
// All components can call useAuth() to get the current user and auth actions.

import { createContext, useContext, useEffect, useState } from 'react'
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  updateProfile,
} from 'firebase/auth'
import { auth, googleProvider } from '../firebase'
import axiosClient from '../api/axiosClient'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null)
  const [loading, setLoading] = useState(true)

  // ── Sync Firebase Auth user to Firestore via Go backend ─────────────────
  // After any successful sign-in, POST /api/users/me so Firestore always has
  // an up-to-date user document (username, avatar, email).
  const syncUserProfile = async () => {
    try {
      await axiosClient.post('/api/users/me', {})
    } catch {
      // Non-blocking — profile sync failure shouldn't break the auth flow
    }
  }

  // Register with email + password
  const register = async (email, password, displayName) => {
    const cred = await createUserWithEmailAndPassword(auth, email, password)
    if (displayName) {
      await updateProfile(cred.user, { displayName })
    }
    await syncUserProfile()
    return cred
  }

  // Login with email + password
  const login = async (email, password) => {
    const cred = await signInWithEmailAndPassword(auth, email, password)
    await syncUserProfile()
    return cred
  }

  // Login with Google — opens popup
  const loginWithGoogle = async () => {
    const cred = await signInWithPopup(auth, googleProvider)
    await syncUserProfile()
    return cred
  }

  // Logout
  const logout = () => signOut(auth)

  // Subscribe to Firebase Auth state changes
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user)
      setLoading(false)
    })
    return unsubscribe // cleanup on unmount
  }, [])

  const value = {
    currentUser,
    loading,
    register,
    login,
    loginWithGoogle,
    logout,
  }

  return (
    <AuthContext.Provider value={value}>
      {/* Don't render children until Firebase has resolved the auth state */}
      {!loading && children}
    </AuthContext.Provider>
  )
}

// Custom hook for consuming auth context
export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within an AuthProvider')
  return context
}
