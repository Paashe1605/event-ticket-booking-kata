import { CalendarDays, DollarSign, Gauge, Ticket } from 'lucide-react'

import { useCurrency } from '../context/CurrencyContext'
import { useI18n } from '../context/I18nContext'
import type { AdminAnalytics } from '../types'

export function AdminAnalyticsStrip({ analytics }: { analytics: AdminAnalytics | null }) {
  const { t } = useI18n()
  const { formatPrice } = useCurrency()

  if (!analytics) {
    return (
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-20 animate-pulse rounded-2xl border border-zinc-200 bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900" />
        ))}
      </div>
    )
  }

  const cards = [
    { icon: CalendarDays, label: t.analyticsEvents, value: `${analytics.upcoming_events} / ${analytics.total_events}`, sub: 'Upcoming / Total' },
    { icon: Ticket, label: t.analyticsSold, value: String(analytics.confirmed_tickets_sold), sub: analytics.top_event_name ? `Top: ${analytics.top_event_name}` : 'No sales yet' },
    { icon: DollarSign, label: t.analyticsRevenue, value: formatPrice(analytics.gross_revenue), sub: `${analytics.total_bookings} bookings` },
    { icon: Gauge, label: t.analyticsOccupancy, value: `${analytics.occupancy_rate.toFixed(1)}%`, sub: `${analytics.total_seats_remaining} ${t.seatsLeft}` },
  ]

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {cards.map(({ icon: Icon, label, value, sub }) => (
        <div key={label} className="min-w-0 rounded-2xl border border-zinc-200 bg-white p-3.5 sm:p-4 dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex items-center justify-between gap-2 text-zinc-500 dark:text-zinc-400">
            <span className="truncate text-[11px] font-semibold uppercase tracking-wider">{label}</span>
            <Icon className="h-4 w-4 shrink-0 text-emerald-500" />
          </div>
          <p className="mt-1.5 truncate font-mono text-lg font-extrabold tabular-nums text-zinc-950 sm:text-xl dark:text-zinc-50">
            {value}
          </p>
          <p className="mt-0.5 truncate text-[11px] text-zinc-500">{sub}</p>
        </div>
      ))}
    </div>
  )
}
