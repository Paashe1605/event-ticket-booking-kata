import { createContext, useContext, useState, type ReactNode } from 'react'

import { EVENT_TRANSLATIONS, type EventTranslationDict } from '../i18n/eventTranslations'
import { MANAGE_TRANSLATIONS, type ManageTranslationDict } from '../i18n/manageTranslations'
import { TRANSLATIONS, type Lang, type TranslationDict } from '../i18n/translations'

export type FullTranslationDict = TranslationDict & EventTranslationDict & ManageTranslationDict

interface I18nContextValue {
  lang: Lang
  setLang: (next: Lang) => void
  t: FullTranslationDict
}

const I18nContext = createContext<I18nContextValue | null>(null)

function readInitialLang(): Lang {
  const stored = localStorage.getItem('lang')
  return stored === 'hi' || stored === 'gu' || stored === 'es' ? stored : 'en'
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(readInitialLang)

  const setLang = (next: Lang) => {
    setLangState(next)
    localStorage.setItem('lang', next)
  }

  const t: FullTranslationDict = {
    ...TRANSLATIONS[lang],
    ...EVENT_TRANSLATIONS[lang],
    ...MANAGE_TRANSLATIONS[lang],
  }

  return <I18nContext value={{ lang, setLang, t }}>{children}</I18nContext>
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext)
  if (!ctx) throw new Error('useI18n must be used inside I18nProvider')
  return ctx
}
