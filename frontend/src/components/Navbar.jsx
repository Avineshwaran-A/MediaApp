// Navbar.jsx — Top navigation bar with logo, create post button, and user menu

import { useState, useRef, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Navbar({ onCreatePost }) {
  const { currentUser, logout } = useAuth()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef(null)

  // Close dropdown when clicking outside
  useEffect(() => {
    const handler = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const handleLogout = async () => {
    await logout()
    navigate('/auth')
  }

  const avatarUrl =
    currentUser?.photoURL ||
    `https://api.dicebear.com/8.x/initials/svg?seed=${encodeURIComponent(currentUser?.displayName || currentUser?.email || 'U')}&backgroundColor=6270f1&textColor=ffffff`

  return (
    <header className="fixed top-0 left-0 right-0 z-40 border-b border-surface-border"
      style={{ background: 'rgba(15,15,20,0.85)', backdropFilter: 'blur(16px)' }}>
      <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between gap-4">

        {/* Logo */}
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="w-8 h-8 rounded-xl bg-gradient-brand flex items-center justify-center
                          shadow-glow-brand group-hover:scale-110 transition-transform duration-200">
            <svg viewBox="0 0 24 24" fill="none" className="w-4 h-4 text-white" stroke="currentColor" strokeWidth={2.5}>
              <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
            </svg>
          </div>
          <span className="font-display font-bold text-lg text-white">MediaApp</span>
        </Link>

        {/* Right section */}
        <div className="flex items-center gap-3">
          {/* Create Post Button */}
          <button
            id="create-post-btn"
            onClick={onCreatePost}
            className="btn-primary text-sm px-4 py-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            <span className="hidden sm:inline">New Post</span>
          </button>

          {/* User avatar + dropdown */}
          <div className="relative" ref={menuRef}>
            <button
              id="user-menu-btn"
              onClick={() => setMenuOpen((o) => !o)}
              className="w-9 h-9 rounded-full overflow-hidden border-2 border-surface-border
                         hover:border-brand-500 transition-colors duration-200"
            >
              <img src={avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
            </button>

            {menuOpen && (
              <div className="absolute right-0 mt-2 w-52 card shadow-lg animate-fade-in py-1">
                <div className="px-4 py-3 border-b border-surface-border">
                  <p className="text-sm font-semibold text-white truncate">
                    {currentUser?.displayName || 'User'}
                  </p>
                  <p className="text-xs text-gray-500 truncate">{currentUser?.email}</p>
                </div>

                <Link
                  to="/profile"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-3 px-4 py-2.5 text-sm text-gray-300
                             hover:bg-surface-hover hover:text-white transition-colors"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z" />
                  </svg>
                  Profile
                </Link>

                <button
                  id="logout-btn"
                  onClick={handleLogout}
                  className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-red-400
                             hover:bg-surface-hover hover:text-red-300 transition-colors"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0 0 13.5 3h-6a2.25 2.25 0 0 0-2.25 2.25v13.5A2.25 2.25 0 0 0 7.5 21h6a2.25 2.25 0 0 0 2.25-2.25V15m3 0 3-3m0 0-3-3m3 3H9" />
                  </svg>
                  Sign Out
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  )
}
