export type CurrencyCode = 'USD' | 'INR' | 'EUR' | 'GBP' | 'JPY' | 'AED'

export interface CurrencyMeta {
  code: CurrencyCode
  symbol: string
  rate: number
  decimals: number
}

export const CURRENCIES: CurrencyMeta[] = [
  { code: 'USD', symbol: '$', rate: 1, decimals: 2 },
  { code: 'INR', symbol: '₹', rate: 84, decimals: 2 },
  { code: 'EUR', symbol: '€', rate: 0.92, decimals: 2 },
  { code: 'GBP', symbol: '£', rate: 0.79, decimals: 2 },
  { code: 'JPY', symbol: '¥', rate: 150, decimals: 0 },
  { code: 'AED', symbol: 'د.إ', rate: 3.67, decimals: 2 },
]

const CURRENCY_MAP = Object.fromEntries(CURRENCIES.map((c) => [c.code, c])) as Record<
  CurrencyCode,
  CurrencyMeta
>

export const localeProvider = {
  getTimeZone: () => Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
  getLanguage: () => (typeof navigator !== 'undefined' ? navigator.language : 'en-US') || 'en-US',
}

export function isCurrencyCode(value: string | null): value is CurrencyCode {
  return Boolean(value && value in CURRENCY_MAP)
}

export function detectRegionCurrency(timeZone: string, language: string): CurrencyCode {
  const tz = timeZone.trim()
  const lang = language.trim()
  const lowerLang = lang.toLowerCase()

  if (
    tz === 'Asia/Kolkata' ||
    tz === 'Asia/Calcutta' ||
    lowerLang.endsWith('-in') ||
    /^(hi|gu|mr)(-|$)/.test(lowerLang)
  ) {
    return 'INR'
  }
  if (tz === 'Europe/London' || lowerLang === 'en-gb') return 'GBP'
  if (
    tz.startsWith('Europe/') ||
    /^(fr|de)(-|$)/.test(lowerLang) ||
    (lowerLang.startsWith('es') && !lowerLang.endsWith('-us'))
  ) {
    return 'EUR'
  }
  if (tz === 'Asia/Tokyo' || lowerLang.startsWith('ja')) return 'JPY'
  if (tz === 'Asia/Dubai' || lowerLang === 'ar-ae') return 'AED'
  return 'USD'
}

export function formatCurrency(baseAmount: number | string, currency: CurrencyCode): string {
  const meta = CURRENCY_MAP[currency] || CURRENCY_MAP.USD
  const numeric = Number(baseAmount)
  const converted = Number.isFinite(numeric) ? numeric * meta.rate : 0
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: meta.code,
    minimumFractionDigits: meta.decimals,
    maximumFractionDigits: meta.decimals,
  }).format(converted)
}
