import { useEffect, useState } from 'react'
import { CheckCircle2, TicketX } from 'lucide-react'

import { bookingsApi } from '../api/bookingsApi'
import { ApiClientError } from '../api/client'
import { useAuth } from '../context/AuthContext'
import { useI18n } from '../context/I18nContext'
import type { BookingPass, BookingWithEventItem } from '../types'
import { BookingPassCard } from './BookingPassCard'
import { TicketPassModal } from './TicketPassModal'

export function MyBookingsPanel() {
  const { token } = useAuth()
  const { t } = useI18n()
  const [bookings, setBookings] = useState<BookingWithEventItem[]>([])
  const [loading, setLoading] = useState(() => Boolean(token))
  const [nowMs, setNowMs] = useState(() => Date.now())
  const [confirmId, setConfirmId] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [activePass, setActivePass] = useState<BookingPass | null>(null)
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

  const handleViewPass = async (bookingId: string) => {
    if (!token) return
    setError(null)
    try {
      setActivePass(await bookingsApi.getPass(token, bookingId))
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to load pass')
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
          {bookings.map((b) => (
            <BookingPassCard
              key={b.id}
              booking={b}
              nowMs={nowMs}
              isConfirming={confirmId === b.id}
              isBusy={busyId === b.id}
              onRequestCancel={() => setConfirmId(b.id)}
              onConfirmCancel={() => void handleCancel(b.id)}
              onKeepBooking={() => setConfirmId(null)}
              onViewPass={() => void handleViewPass(b.id)}
            />
          ))}
        </div>
      )}

      {activePass && (
        <TicketPassModal pass={activePass} onClose={() => setActivePass(null)} />
      )}
    </div>
  )
}
