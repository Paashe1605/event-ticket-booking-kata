import { Activity, RotateCcw, ShieldCheck } from 'lucide-react'

import { useI18n } from '../context/I18nContext'

export function AuthHero() {
  const { t } = useI18n()
  const cues = [
    { icon: ShieldCheck, title: t.cueLockTitle, desc: t.cueLockDesc },
    { icon: Activity, title: t.cueLiveTitle, desc: t.cueLiveDesc },
    { icon: RotateCcw, title: t.cueCancelTitle, desc: t.cueCancelDesc },
  ]

  return (
    <div className="bg-dot-grid hidden rounded-2xl border border-zinc-200 bg-white p-10 lg:col-span-7 lg:flex lg:flex-col lg:justify-between dark:border-zinc-800 dark:bg-zinc-900/70">
      <div>
        <span className="inline-block rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 font-mono text-[11px] font-semibold tracking-wider text-emerald-700 dark:text-emerald-300">
          {t.heroBadge}
        </span>
        <h2 className="mt-5 text-3xl font-extrabold tracking-tight text-zinc-950 dark:text-zinc-50">
          {t.heroTitle}
        </h2>
        <p className="mt-3 max-w-lg text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
          {t.heroSubtitle}
        </p>
      </div>
      <div className="mt-10 grid gap-4">
        {cues.map(({ icon: Icon, title, desc }) => (
          <div
            key={title}
            className="flex items-start gap-3 rounded-xl border border-zinc-200/80 bg-white/90 p-3.5 dark:border-zinc-800 dark:bg-zinc-950/70"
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
