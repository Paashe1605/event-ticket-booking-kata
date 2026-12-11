import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'

import { detectPreferredLanguage, isSupportedLang, TRANSLATIONS } from '../i18n'
import type { Lang, TranslationDict } from '../i18n/types'
import { localeProvider } from '../utils/currency'

interface I18nContextValue {
  lang: Lang
  setLang: (next: Lang) => void
  t: TranslationDict
  suggestedLang: Lang | null
  dismissSuggestion: () => void
}

const I18nContext = createContext<I18nContextValue | null>(null)

function readInitialLang(): Lang {
  const stored = localStorage.getItem('lang')
  return isSupportedLang(stored) ? stored : 'en'
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(readInitialLang)
  const [dismissed, setDismissed] = useState(
    () => localStorage.getItem('lang_suggestion_dismissed') === 'true',
  )

  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])

  const setLang = (next: Lang) => {
    setLangState(next)
    localStorage.setItem('lang', next)
  }

  const dismissSuggestion = () => {
    setDismissed(true)
    localStorage.setItem('lang_suggestion_dismissed', 'true')
  }

  const detected = detectPreferredLanguage(localeProvider.getLanguage())
  const suggestedLang = !dismissed && detected !== lang ? detected : null

  return (
    <I18nContext value={{ lang, setLang, t: TRANSLATIONS[lang], suggestedLang, dismissSuggestion }}>
      {children}
    </I18nContext>
  )
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext)
  if (!ctx) throw new Error('useI18n must be used inside I18nProvider')
  return ctx
}
