import { useState } from 'react'

interface EventMediaBannerProps {
  category: string
  eventName: string
  bannerUrl?: string | null
  logoUrl?: string | null
  tall?: boolean
}

export function EventMediaBanner({
  category,
  eventName,
  bannerUrl,
  logoUrl,
  tall = false,
}: EventMediaBannerProps) {
  const [bannerFailed, setBannerFailed] = useState(false)
  const [logoFailed, setLogoFailed] = useState(false)
  const showImage = Boolean(bannerUrl && !bannerFailed)
  const heightCls = tall ? 'h-36' : 'h-28'
  const monogram = (category.trim()[0] || 'E').toUpperCase()

  return (
    <div className={`relative w-full overflow-hidden rounded-t-2xl bg-zinc-900 ${heightCls}`}>
      {showImage ? (
        <img
          src={bannerUrl!}
          alt={`${eventName} banner`}
          onError={() => setBannerFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <div
          data-testid="event-banner-fallback"
          className="bg-dot-grid relative flex h-full w-full items-center justify-between bg-zinc-900 px-5 text-zinc-100"
        >
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full opacity-25"
            viewBox="0 0 320 120"
            preserveAspectRatio="none"
          >
            <path d="M0 100 L120 20 L220 85 L320 15" stroke="#10b981" strokeWidth="1.5" fill="none" />
            <circle cx="220" cy="85" r="24" stroke="#10b981" strokeWidth="1" fill="none" />
          </svg>
          <span className="relative z-10 font-mono text-[10px] font-semibold uppercase tracking-widest text-emerald-400">
            {category}
          </span>
          <span className="relative z-10 flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-500/40 bg-emerald-500/15 font-mono text-sm font-bold text-emerald-300">
            {monogram}
          </span>
        </div>
      )}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-zinc-950/75 to-transparent" />
      {logoUrl && !logoFailed && (
        <img
          src={logoUrl}
          alt={`${eventName} logo`}
          onError={() => setLogoFailed(true)}
          className="absolute bottom-2.5 left-4 z-10 h-9 w-9 rounded-lg border border-white/20 bg-white object-cover shadow-sm"
        />
      )}
    </div>
  )
}
