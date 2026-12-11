import { useEffect, useState } from 'react'
import { Calendar, CheckCircle2, MapPin, TicketX } from 'lucide-react'

import { bookingsApi } from '../api/bookingsApi'
import { ApiClientError } from '../api/client'
import { useAuth } from '../context/AuthContext'
import { useI18n } from '../context/I18nContext'
import type { BookingWithEventItem } from '../types'

export function MyBookingsPanel() {
  const { token } = useAuth()
  const { t } = useI18n()
  const [bookings, setBookings] = useState<BookingWithEventItem[]>([])
  const [loading, setLoading] = useState(() => Boolean(token))
  const [nowMs, setNowMs] = useState(() => Date.now())
  const [confirmId, setConfirmId] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [banner, setBanner] = useState<string | null>(null)

  useEffect(() => {
    if (!token) return
    let active = true
    bookingsApi
      .listMine(token)
      .then((data) => {
        if (active) {
          setBookings(data)
          setNowMs(Date.now())
        }
      })
      .catch((err) => {
        if (active) setError(err instanceof ApiClientError ? err.message : 'Failed to load bookings')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [token])

  const handleCancel = async (bookingId: string) => {
    if (!token) return
    setError(null)
    setBusyId(bookingId)
    try {
      const updated = await bookingsApi.cancel(token, bookingId)
      setBookings((prev) =>
        prev.map((b) => (b.id === bookingId ? { ...b, status: updated.status } : b)),
      )
      setConfirmId(null)
      setBanner(t.bookingCancelled)
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Cancel failed')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="space-y-4">
      {banner && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{banner}</span>
        </div>
      )}
      {error && (
        <div role="alert" className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs font-medium text-rose-700 dark:text-rose-300">
          {error}
        </div>
      )}
      {loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-44 animate-pulse rounded-2xl border border-zinc-200 bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900" />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-300 bg-white py-14 text-center dark:border-zinc-800 dark:bg-zinc-900">
          <TicketX className="h-8 w-8 text-zinc-400" />
          <p className="mt-3 text-sm font-medium text-zinc-600 dark:text-zinc-400">{t.noBookings}</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {bookings.map((b) => {
            const isUpcoming = new Date(b.event_datetime).getTime() > nowMs
            const canCancel = b.status === 'confirmed' && isUpcoming
            return (
              <article key={b.id} className="flex flex-col justify-between rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
                <div className="p-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-md border border-zinc-200 bg-zinc-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                      {b.event_code}
                    </span>
                    <span className={`rounded-md border px-2 py-0.5 font-mono text-[11px] font-semibold uppercase ${
                      b.status === 'confirmed'
                        ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                        : 'border-zinc-300 bg-zinc-100 text-zinc-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-400'
                    }`}>
                      {b.status === 'confirmed' ? t.statusConfirmed : t.statusCancelled}
                    </span>
                  </div>
                  <h3 className="mt-3 text-base font-bold text-zinc-950 dark:text-zinc-50">{b.event_name}</h3>
                  <div className="mt-2 space-y-1 text-xs text-zinc-600 dark:text-zinc-400">
                    <p className="flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5" /><span>{b.event_venue}</span></p>
                    <p className="flex items-center gap-1.5"><Calendar className="h-3.5 w-3.5" /><span>{new Date(b.event_datetime).toLocaleString()}</span></p>
                    <p className="text-[11px] text-zinc-500">{t.bookedOn}: {new Date(b.booked_at).toLocaleDateString()}</p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-dashed border-zinc-200 px-5 py-3.5 dark:border-zinc-800">
                  <div className="flex items-center gap-4 text-xs">
                    <div><span className="text-zinc-500">{t.ticketsLabel}: </span><strong className="font-mono">{b.tickets}</strong></div>
                    <div><span className="text-zinc-500">{t.totalPaid}: </span><strong className="font-mono tabular-nums">${Number(b.total_price).toFixed(2)}</strong></div>
                  </div>
                  {canCancel ? (
                    confirmId === b.id ? (
                      <div className="flex items-center gap-2">
                        <button type="button" disabled={busyId === b.id} onClick={() => void handleCancel(b.id)} className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-500 disabled:opacity-60">
                          {t.confirmCancel}
                        </button>
                        <button type="button" onClick={() => setConfirmId(null)} className="rounded-lg border border-zinc-200 px-2.5 py-1.5 text-xs font-medium dark:border-zinc-700">
                          {t.keepBooking}
                        </button>
                      </div>
                    ) : (
                      <button type="button" onClick={() => setConfirmId(b.id)} className="rounded-lg border border-rose-500/30 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-500/10 dark:text-rose-300">
                        {t.cancelBooking}
                      </button>
                    )
                  ) : (
                    b.status === 'confirmed' && <span className="font-mono text-[11px] text-zinc-500">{t.eventStarted}</span>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}
