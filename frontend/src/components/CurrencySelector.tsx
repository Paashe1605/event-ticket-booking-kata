import { CURRENCIES, type CurrencyCode } from '../utils/currency'
import { useCurrency } from '../context/CurrencyContext'

export function CurrencySelector() {
  const { currency, setCurrency } = useCurrency()

  return (
    <select
      aria-label="Currency"
      value={currency}
      onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
      className="h-8 rounded-lg border border-zinc-200 bg-zinc-50 px-2 font-mono text-xs font-medium text-zinc-700 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
    >
      {CURRENCIES.map((item) => (
        <option key={item.code} value={item.code}>
          {item.symbol} {item.code}
        </option>
      ))}
    </select>
  )
}
