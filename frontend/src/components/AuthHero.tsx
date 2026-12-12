import { Activity, MapPin, RotateCcw, ShieldCheck } from 'lucide-react'

import { useCurrency } from '../context/CurrencyContext'
import { useI18n } from '../context/I18nContext'

function MiniQrMotif() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 28 28"
      className="h-11 w-11 shrink-0 rounded-md border border-zinc-200 bg-white p-1 text-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
      fill="currentColor"
    >
      <rect x="2" y="2" width="8" height="8" rx="1" />
      <rect x="4" y="4" width="4" height="4" fill="none" stroke="currentColor" strokeWidth="1.2" />
      <rect x="18" y="2" width="8" height="8" rx="1" />
      <rect x="2" y="18" width="8" height="8" rx="1" />
      <rect x="13" y="4" width="2" height="4" />
      <rect x="12" y="12" width="4" height="4" />
      <rect x="18" y="14" width="3" height="2" />
      <rect x="14" y="20" width="5" height="2" />
      <rect x="21" y="19" width="5" height="6" />
    </svg>
  )
}

export function AuthHero() {
  const { t } = useI18n()
  const { formatPrice } = useCurrency()
  const cues = [
    { icon: ShieldCheck, title: t.cueLockTitle, desc: t.cueLockDesc },
    { icon: Activity, title: t.cueLiveTitle, desc: t.cueLiveDesc },
    { icon: RotateCcw, title: t.cueCancelTitle, desc: t.cueCancelDesc },
  ]

  return (
    <div className="bg-dot-grid relative hidden overflow-hidden rounded-2xl border border-zinc-200 bg-white p-9 lg:col-span-7 lg:flex lg:flex-col lg:justify-between dark:border-zinc-800 dark:bg-zinc-900/70">
      <div
        aria-hidden="true"
        className="animate-ambient-pulse pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-emerald-500/15 blur-3xl dark:bg-emerald-400/10"
      />
      <div className="relative">
        <span className="inline-block rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 font-mono text-[11px] font-semibold tracking-wider text-emerald-700 dark:text-emerald-300">
          {t.heroBadge}
        </span>
        <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-zinc-950 dark:text-zinc-50">
          {t.heroTitle}
        </h2>
        <p className="mt-2.5 max-w-lg text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
          {t.heroSubtitle}
        </p>

        <div className="animate-float-gentle relative mt-6 max-w-md overflow-hidden rounded-xl border border-zinc-200/90 bg-white/95 p-4 shadow-sm backdrop-blur-sm dark:border-zinc-800 dark:bg-zinc-950/90">
          <div
            aria-hidden="true"
            className="animate-scan-sweep pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-emerald-400/15 to-transparent"
          />
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span
                  translate="no"
                  className="rounded border border-zinc-200 bg-zinc-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-zinc-700 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
                >
                  CONF-2026
                </span>
                <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
                  PASS-VERIFIED
                </span>
              </div>
              <p className="mt-1.5 text-sm font-bold text-zinc-950 dark:text-zinc-50">
                Global Architecture Summit
              </p>
              <p className="mt-0.5 flex items-center gap-1 text-xs text-zinc-500 dark:text-zinc-400">
                <MapPin className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                <span>Main Auditorium · Gate B</span>
              </p>
            </div>
            <MiniQrMotif />
          </div>
          <div className="mt-3 flex items-center justify-between border-t border-dashed border-zinc-200 pt-2.5 dark:border-zinc-800">
            <span className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
              VIP · 1 PASS
            </span>
            <span
              data-testid="hero-preview-price"
              translate="no"
              className="font-mono text-sm font-bold tabular-nums text-zinc-950 dark:text-zinc-50"
            >
              {formatPrice(149)}
            </span>
          </div>
        </div>
      </div>

      <div className="relative mt-6 grid gap-3">
        {cues.map(({ icon: Icon, title, desc }) => (
          <div
            key={title}
            className="flex items-start gap-3 rounded-xl border border-zinc-200/80 bg-white/90 p-3 dark:border-zinc-800 dark:bg-zinc-950/70"
          >
            <Icon className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <div>
              <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">{title}</p>
              <p className="text-xs text-zinc-600 dark:text-zinc-400">{desc}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
