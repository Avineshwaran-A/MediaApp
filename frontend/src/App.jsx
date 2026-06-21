// App.jsx — Root component with React Router v6 and protected route wrapper

import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import AuthPage from './pages/AuthPage'
import FeedPage from './pages/FeedPage'
import ProfilePage from './pages/ProfilePage'

// ─── ProtectedRoute ───────────────────────────────────────────────────────────
// Redirects unauthenticated users to /auth.
// Uses the AuthContext's currentUser (resolved by Firebase onAuthStateChanged).
function ProtectedRoute({ children }) {
  const { currentUser, loading } = useAuth()
  if (loading) {
    // Auth state is still resolving — show a centered spinner
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-gradient-brand flex items-center justify-center shadow-glow-brand">
            <svg viewBox="0 0 24 24" fill="none" className="w-6 h-6 text-white" stroke="currentColor" strokeWidth={2.5}>
              <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
            </svg>
          </div>
          <svg className="w-5 h-5 animate-spin text-brand-400" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
        </div>
      </div>
    )
  }
  return currentUser ? children : <Navigate to="/auth" replace />
}

// ─── PublicRoute ──────────────────────────────────────────────────────────────
// Redirects already-authenticated users away from /auth to the feed.
function PublicRoute({ children }) {
  const { currentUser, loading } = useAuth()
  if (loading) return null
  return !currentUser ? children : <Navigate to="/" replace />
}

export default function App() {
  return (
    // AuthProvider must wrap the entire app so all routes can access auth state
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Auth page — accessible only when logged out */}
          <Route
            path="/auth"
            element={
              <PublicRoute>
                <AuthPage />
              </PublicRoute>
            }
          />

          {/* Main feed — protected */}
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <FeedPage />
              </ProtectedRoute>
            }
          />

          {/* Profile page — protected */}
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <ProfilePage />
              </ProtectedRoute>
            }
          />

          {/* Catch-all — redirect to feed */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
