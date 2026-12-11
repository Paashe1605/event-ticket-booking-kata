import { createContext, useContext, useState, type ReactNode } from 'react'

import {
  detectRegionCurrency,
  formatCurrency,
  isCurrencyCode,
  localeProvider,
  type CurrencyCode,
} from '../utils/currency'

interface CurrencyContextValue {
  currency: CurrencyCode
  setCurrency: (next: CurrencyCode) => void
  formatPrice: (amount: number | string) => string
}

const CurrencyContext = createContext<CurrencyContextValue | null>(null)

function readInitialCurrency(): CurrencyCode {
  const stored = localStorage.getItem('currency')
  if (isCurrencyCode(stored)) return stored
  return detectRegionCurrency(localeProvider.getTimeZone(), localeProvider.getLanguage())
}

export function CurrencyProvider({ children }: { children: ReactNode }) {
  const [currency, setCurrencyState] = useState<CurrencyCode>(readInitialCurrency)

  const setCurrency = (next: CurrencyCode) => {
    setCurrencyState(next)
    localStorage.setItem('currency', next)
  }

  const formatPrice = (amount: number | string) => formatCurrency(amount, currency)

  return <CurrencyContext value={{ currency, setCurrency, formatPrice }}>{children}</CurrencyContext>
}

export function useCurrency(): CurrencyContextValue {
  const ctx = useContext(CurrencyContext)
  if (!ctx) throw new Error('useCurrency must be used inside CurrencyProvider')
  return ctx
}
