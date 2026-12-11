import { CalendarDays, DollarSign, Gauge, Ticket } from 'lucide-react'

import type { AdminAnalytics } from '../types'

export function AdminAnalyticsStrip({ analytics }: { analytics: AdminAnalytics | null }) {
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
    { icon: CalendarDays, label: 'Events', value: `${analytics.upcoming_events} / ${analytics.total_events}`, sub: 'Upcoming / Total' },
    { icon: Ticket, label: 'Tickets Sold', value: String(analytics.confirmed_tickets_sold), sub: analytics.top_event_name ? `Top: ${analytics.top_event_name}` : 'No sales yet' },
    { icon: DollarSign, label: 'Gross Revenue', value: `$${Number(analytics.gross_revenue).toFixed(2)}`, sub: `${analytics.total_bookings} bookings` },
    { icon: Gauge, label: 'Occupancy', value: `${analytics.occupancy_rate.toFixed(1)}%`, sub: `${analytics.total_seats_remaining} seats left` },
  ]

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map(({ icon: Icon, label, value, sub }) => (
        <div key={label} className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex items-center justify-between text-zinc-500 dark:text-zinc-400">
            <span className="text-[11px] font-semibold uppercase tracking-wider">{label}</span>
            <Icon className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="mt-1.5 font-mono text-xl font-extrabold tabular-nums text-zinc-950 dark:text-zinc-50">
            {value}
          </p>
          <p className="mt-0.5 truncate text-[11px] text-zinc-500">{sub}</p>
        </div>
      ))}
    </div>
  )
}
