interface MotifSpec {
  kind: 'ticket' | 'qr' | 'shield' | 'seats'
  left: string
  duration: string
  delay: string
  size: number
}

const MOTIFS: MotifSpec[] = [
  { kind: 'ticket', left: '6%', duration: '22s', delay: '-4s', size: 42 },
  { kind: 'qr', left: '22%', duration: '28s', delay: '-14s', size: 36 },
  { kind: 'shield', left: '41%', duration: '25s', delay: '-9s', size: 38 },
  { kind: 'seats', left: '58%', duration: '31s', delay: '-19s', size: 44 },
  { kind: 'ticket', left: '74%', duration: '20s', delay: '-7s', size: 34 },
  { kind: 'qr', left: '88%', duration: '27s', delay: '-16s', size: 40 },
  { kind: 'shield', left: '15%', duration: '32s', delay: '-22s', size: 32 },
]

function MotifGlyph({ kind, size }: { kind: MotifSpec['kind']; size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.4">
      {kind === 'ticket' && (
        <>
          <path d="M4 9a2 2 0 0 1 2-2h20a2 2 0 0 1 2 2v4a3 3 0 0 0 0 6v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-4a3 3 0 0 0 0-6V9Z" />
          <path d="M12 10v12" strokeDasharray="2 2" />
        </>
      )}
      {kind === 'qr' && (
        <>
          <rect x="4" y="4" width="9" height="9" rx="1.5" />
          <rect x="19" y="4" width="9" height="9" rx="1.5" />
          <rect x="4" y="19" width="9" height="9" rx="1.5" />
          <path d="M19 20h4v4h-4zm5 5h4v3h-4z" />
        </>
      )}
      {kind === 'shield' && (
        <>
          <path d="M16 4 6 8v7c0 6.2 4.3 11.4 10 13 5.7-1.6 10-6.8 10-13V8L16 4Z" />
          <path d="m12 16 2.8 2.8L20 13" />
        </>
      )}
      {kind === 'seats' && (
        <>
          <rect x="5" y="6" width="6" height="6" rx="1" />
          <rect x="13" y="6" width="6" height="6" rx="1" />
          <rect x="21" y="6" width="6" height="6" rx="1" />
          <rect x="5" y="16" width="6" height="6" rx="1" />
          <rect x="13" y="16" width="6" height="6" rx="1" />
          <rect x="21" y="16" width="6" height="6" rx="1" />
        </>
      )}
    </svg>
  )
}

export function AmbientBackdrop() {
  return (
    <div
      data-testid="ambient-backdrop"
      aria-hidden="true"
      className="no-print pointer-events-none fixed inset-0 -z-10 overflow-hidden"
    >
      <div className="animate-ambient-pulse absolute -top-28 -left-24 h-80 w-80 rounded-full bg-emerald-500/10 blur-3xl dark:bg-emerald-400/10" />
      <div className="animate-ambient-pulse absolute -right-24 bottom-0 h-80 w-80 rounded-full bg-zinc-400/15 blur-3xl dark:bg-zinc-600/10" />
      {MOTIFS.map((item, idx) => (
        <div
          key={`${item.kind}-${idx}`}
          className="animate-drift-up absolute bottom-0 text-emerald-700 opacity-[0.06] dark:text-emerald-300 dark:opacity-[0.09]"
          style={{
            left: item.left,
            animationDuration: item.duration,
            animationDelay: item.delay,
          }}
        >
          <MotifGlyph kind={item.kind} size={item.size} />
        </div>
      ))}
    </div>
  )
}
