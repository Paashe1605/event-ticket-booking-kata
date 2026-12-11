import { Globe, X } from 'lucide-react'
import { useI18n } from '../context/I18nContext'
import { SUPPORTED_LOCALES } from '../i18n'

export function LocaleSuggestionBanner() {
  const { suggestedLang, setLang, dismissSuggestion, t } = useI18n()
  if (!suggestedLang) return null

  const meta = SUPPORTED_LOCALES.find((l) => l.code === suggestedLang)
  if (!meta) return null

  const message = t.switchSuggestion.replace('{lang}', meta.nativeName)

  return (
    <div
      role="status"
      className="border-b border-emerald-200 bg-emerald-50/80 px-4 py-2 text-xs text-emerald-950 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-200"
    >
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-2 font-medium">
          <Globe className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
          <span>{message}</span>
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setLang(suggestedLang)}
            className="rounded-md bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white transition hover:bg-emerald-500"
          >
            {t.switchBtn}
          </button>
          <button
            type="button"
            aria-label={t.dismissBtn}
            onClick={dismissSuggestion}
            className="inline-flex items-center gap-1 rounded-md border border-emerald-300/70 px-2 py-1 text-xs font-medium hover:bg-emerald-100 dark:border-emerald-800 dark:hover:bg-emerald-900/50"
          >
            <X className="h-3 w-3" />
            <span>{t.dismissBtn}</span>
          </button>
        </div>
      </div>
    </div>
  )
}
