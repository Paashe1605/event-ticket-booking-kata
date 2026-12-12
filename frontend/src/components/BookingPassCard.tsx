import { Calendar, ExternalLink, MapPin, QrCode } from 'lucide-react'

import { useCurrency } from '../context/CurrencyContext'
import { useI18n } from '../context/I18nContext'
import type { BookingWithEventItem } from '../types'
import { EventMediaBanner } from './EventMediaBanner'

interface BookingPassCardProps {
  booking: BookingWithEventItem
  nowMs: number
  isConfirming: boolean
  isBusy: boolean
  onRequestCancel: () => void
  onConfirmCancel: () => void
  onKeepBooking: () => void
  onViewPass: () => void
}

export function BookingPassCard({
  booking: b,
  nowMs,
  isConfirming,
  isBusy,
  onRequestCancel,
  onConfirmCancel,
  onKeepBooking,
  onViewPass,
}: BookingPassCardProps) {
  const { t } = useI18n()
  const { formatPrice } = useCurrency()
  const isUpcoming = new Date(b.event_datetime).getTime() > nowMs
  const canCancel = b.status === 'confirmed' && isUpcoming
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(b.event_venue)}`

  return (
    <article className="animate-card-enter flex min-w-0 flex-col justify-between overflow-hidden rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
      <div>
        <EventMediaBanner
          category={b.event_category}
          eventName={b.event_name}
          bannerUrl={b.banner_url}
          logoUrl={b.logo_url}
        />
        <div className="p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span
              translate="no"
              className="rounded-md border border-zinc-200 bg-zinc-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
            >
              {b.event_code}
            </span>
            <span
              className={`rounded-md border px-2 py-0.5 font-mono text-[11px] font-semibold uppercase ${
                b.status === 'confirmed'
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                  : 'border-zinc-300 bg-zinc-100 text-zinc-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-400'
              }`}
            >
              {b.status === 'confirmed' ? t.statusConfirmed : t.statusCancelled}
            </span>
          </div>
          <h3 className="mt-3 break-words text-base font-bold text-zinc-950 dark:text-zinc-50">{b.event_name}</h3>
          <div className="mt-2 space-y-1 text-xs text-zinc-600 dark:text-zinc-400">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="flex min-w-0 items-center gap-1.5"><MapPin className="h-3.5 w-3.5 shrink-0" /><span className="break-words">{b.event_venue}</span></p>
              <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-emerald-600 hover:underline dark:text-emerald-400">
                <span>Maps</span><ExternalLink className="h-3 w-3" />
              </a>
            </div>
            <p className="flex items-center gap-1.5"><Calendar className="h-3.5 w-3.5" /><span>{new Date(b.event_datetime).toLocaleString()}</span></p>
            <p className="text-[11px] text-zinc-500">{t.bookedOn}: {new Date(b.booked_at).toLocaleDateString()}</p>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-dashed border-zinc-200 px-5 py-3.5 dark:border-zinc-800">
        <div className="flex items-center gap-4 text-xs">
          <div><span className="text-zinc-500">{t.ticketsLabel}: </span><strong className="font-mono">{b.tickets}</strong></div>
          <div>
            <span className="text-zinc-500">{t.totalPaid}: </span>
            <strong translate="no" className="font-mono tabular-nums">{formatPrice(b.total_price)}</strong>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {b.status === 'confirmed' && (
            <button type="button" onClick={onViewPass} className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500">
              <QrCode className="h-3.5 w-3.5" />
              <span>{t.viewPass}</span>
            </button>
          )}
          {canCancel ? (
            isConfirming ? (
              <div className="flex items-center gap-2">
                <button type="button" disabled={isBusy} onClick={onConfirmCancel} className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-500 disabled:opacity-60">
                  {t.confirmCancel}
                </button>
                <button type="button" onClick={onKeepBooking} className="rounded-lg border border-zinc-200 px-2.5 py-1.5 text-xs font-medium dark:border-zinc-700">
                  {t.keepBooking}
                </button>
              </div>
            ) : (
              <button type="button" onClick={onRequestCancel} className="rounded-lg border border-rose-500/30 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-500/10 dark:text-rose-300">
                {t.cancelBooking}
              </button>
            )
          ) : (
            b.status === 'confirmed' && <span className="font-mono text-[11px] text-zinc-500">{t.eventStarted}</span>
          )}
        </div>
      </div>
    </article>
  )
}
