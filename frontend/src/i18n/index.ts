import { de } from './locales/de'
import { en } from './locales/en'
import { es } from './locales/es'
import { fr } from './locales/fr'
import { gu } from './locales/gu'
import { hi } from './locales/hi'
import { ja } from './locales/ja'
import { mr } from './locales/mr'
import type { Lang, LocaleMeta, TranslationDict } from './types'

export const SUPPORTED_LOCALES: LocaleMeta[] = [
  { code: 'en', short: 'EN', nativeName: 'English', englishName: 'English' },
  { code: 'hi', short: 'हिं', nativeName: 'हिन्दी', englishName: 'Hindi' },
  { code: 'gu', short: 'ગુજ', nativeName: 'ગુજરાતી', englishName: 'Gujarati' },
  { code: 'mr', short: 'मरा', nativeName: 'मराठी', englishName: 'Marathi' },
  { code: 'es', short: 'ES', nativeName: 'Español', englishName: 'Spanish' },
  { code: 'fr', short: 'FR', nativeName: 'Français', englishName: 'French' },
  { code: 'de', short: 'DE', nativeName: 'Deutsch', englishName: 'German' },
  { code: 'ja', short: 'JA', nativeName: '日本語', englishName: 'Japanese' },
]

export const TRANSLATIONS: Record<Lang, TranslationDict> = {
  en, hi, gu, mr, es, fr, de, ja,
}

export function isSupportedLang(value: string | null): value is Lang {
  return Boolean(value && value in TRANSLATIONS)
}

export function detectPreferredLanguage(browserLang: string): Lang {
  const base = browserLang.trim().toLowerCase().split(/[-_]/)[0]
  return isSupportedLang(base) ? base : 'en'
}
