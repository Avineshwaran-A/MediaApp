// DeleteModal.jsx — Animated confirmation modal for post deletion

import { useEffect } from 'react'

/**
 * @param {object}   props
 * @param {boolean}  props.open       — Whether the modal is visible
 * @param {string}   props.caption    — Post caption snippet shown in the modal
 * @param {boolean}  props.deleting   — True while the API request is in-flight
 * @param {Function} props.onConfirm  — Called when the user clicks "Delete"
 * @param {Function} props.onCancel   — Called when the user clicks "Cancel" or the overlay
 */
export default function DeleteModal({ open, caption, deleting, onConfirm, onCancel }) {
  // Prevent body scroll while modal is open
  useEffect(() => {
    if (open) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => { document.body.style.overflow = '' }
  }, [open])

  // Trap Escape key
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape' && !deleting) onCancel() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onCancel, deleting])

  if (!open) return null

  return (
    /* Overlay */
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(4px)' }}
      onClick={!deleting ? onCancel : undefined}
    >
      {/* Modal card — stop click propagation so clicking inside doesn't close */}
      <div
        className="w-full max-w-sm rounded-2xl border border-surface-border bg-surface-card p-6 shadow-2xl
                   animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Icon */}
        <div className="flex items-center justify-center w-12 h-12 rounded-full bg-red-500/10 mx-auto mb-4">
          <svg className="w-6 h-6 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round"
              d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16
                 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456
                 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0
                 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037
                 -2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" />
          </svg>
        </div>

        {/* Heading */}
        <h2 className="text-lg font-bold text-white text-center mb-1">Delete Post?</h2>
        <p className="text-sm text-gray-400 text-center mb-4">
          This action is permanent and cannot be undone.
        </p>

        {/* Caption preview */}
        {caption && (
          <div className="rounded-xl bg-surface-hover border border-surface-border px-3 py-2.5 mb-5">
            <p className="text-xs text-gray-500 uppercase tracking-wide font-medium mb-1">Post preview</p>
            <p className="text-sm text-gray-300 line-clamp-2">{caption}</p>
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-3">
          <button
            id="delete-modal-cancel"
            onClick={onCancel}
            disabled={deleting}
            className="flex-1 px-4 py-2.5 rounded-xl border border-surface-border text-sm font-medium
                       text-gray-300 hover:text-white hover:bg-surface-hover transition-colors
                       disabled:opacity-40"
          >
            Cancel
          </button>
          <button
            id="delete-modal-confirm"
            onClick={onConfirm}
            disabled={deleting}
            className="flex-1 px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-sm font-semibold
                       text-white transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {deleting ? (
              <>
                <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Deleting…
              </>
            ) : (
              'Delete'
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
