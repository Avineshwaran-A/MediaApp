// PostSkeleton.jsx — Animated shimmer placeholder shown while feed is loading

export default function PostSkeleton() {
  return (
    <div className="card p-5 space-y-4">
      {/* Header row */}
      <div className="flex items-center gap-3">
        <div className="skeleton w-10 h-10 rounded-full flex-shrink-0" />
        <div className="flex-1 space-y-2">
          <div className="skeleton h-3.5 w-32 rounded" />
          <div className="skeleton h-3 w-20 rounded" />
        </div>
      </div>

      {/* Caption */}
      <div className="space-y-2">
        <div className="skeleton h-3 w-full rounded" />
        <div className="skeleton h-3 w-4/5 rounded" />
      </div>

      {/* Image placeholder */}
      <div className="skeleton w-full h-64 rounded-xl" />

      {/* Action bar */}
      <div className="flex items-center gap-4">
        <div className="skeleton h-8 w-16 rounded-lg" />
        <div className="skeleton h-8 w-20 rounded-lg" />
      </div>
    </div>
  )
}
