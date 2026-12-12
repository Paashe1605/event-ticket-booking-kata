import { Calendar, ExternalLink, MapPin, Ticket } from 'lucide-react'

import { useCurrency } from '../context/CurrencyContext'
import { useI18n } from '../context/I18nContext'
import type { EventItem } from '../types'
import { EventMediaBanner } from './EventMediaBanner'

interface EventCardProps {
  event: EventItem
  nowMs: number
  onBook: (event: EventItem) => void
}

export function EventCard({ event, nowMs, onBook }: EventCardProps) {
  const { t } = useI18n()
  const { formatPrice } = useCurrency()
  const isStarted = new Date(event.event_datetime).getTime() <= nowMs
  const isSoldOut = event.seats_available === 0
  const isDisabled = isStarted || isSoldOut
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(event.venue)}`

  const formattedDate = new Date(event.event_datetime).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })

  const seatBadge = () => {
    if (isSoldOut) {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-md border border-rose-500/30 bg-rose-500/10 px-2 py-0.5 font-mono text-[11px] font-semibold text-rose-700 dark:text-rose-300">
          {t.statusSoldOut}
        </span>
      )
    }
    if (event.seats_available <= 10) {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 font-mono text-[11px] font-semibold text-amber-700 dark:text-amber-300">
          {t.onlyLeft.replace('{n}', String(event.seats_available))}
        </span>
      )
    }
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
        {event.seats_available} {t.seatsLeft}
      </span>
    )
  }

  const buttonLabel = isStarted ? t.eventStarted : isSoldOut ? t.statusSoldOut : t.bookBtn

  return (
    <article className="animate-card-enter flex min-w-0 flex-col justify-between overflow-hidden rounded-2xl border border-zinc-200 bg-white transition-transform duration-150 hover:-translate-y-0.5 dark:border-zinc-800 dark:bg-zinc-900">
      <div>
        <EventMediaBanner
          category={event.category}
          eventName={event.name}
          bannerUrl={event.banner_url}
          logoUrl={event.logo_url}
        />
        <div className="p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span
              translate="no"
              className="rounded-md border border-zinc-200 bg-zinc-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
            >
              {event.event_code}
            </span>
            <span className="rounded-md border border-zinc-200 px-2 py-0.5 text-[11px] font-medium capitalize text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
              {event.category}
            </span>
          </div>
          <h3 className="mt-3 break-words text-base font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
            {event.name}
          </h3>
          <div className="mt-3 space-y-1.5 text-xs text-zinc-600 dark:text-zinc-400">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="flex min-w-0 items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 shrink-0" />
                <span className="break-words">{event.venue}</span>
              </p>
              <a
                href={mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-emerald-600 hover:underline dark:text-emerald-400"
              >
                <span>Maps</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
            <p className="flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 shrink-0" />
              <span>{formattedDate}</span>
            </p>
          </div>
        </div>
      </div>

      <div className="border-t border-dashed border-zinc-200 px-5 py-4 dark:border-zinc-800">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p
              translate="no"
              className="font-mono text-lg font-bold tabular-nums text-zinc-950 dark:text-zinc-50"
            >
              {formatPrice(event.ticket_price)}
            </p>
            <div className="mt-1">{seatBadge()}</div>
          </div>

          <button
            type="button"
            disabled={isDisabled}
            onClick={() => onBook(event)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition-all hover:bg-emerald-500 active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-zinc-200 disabled:text-zinc-500 dark:disabled:bg-zinc-800 dark:disabled:text-zinc-500"
          >
            <Ticket className="h-3.5 w-3.5" />
            <span>{buttonLabel}</span>
          </button>
        </div>
      </div>
    </article>
  )
}
