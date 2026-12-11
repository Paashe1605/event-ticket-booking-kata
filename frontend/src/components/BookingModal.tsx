import { useState, type FormEvent } from 'react'
import { createPortal } from 'react-dom'
import { Loader2, Minus, Plus, X } from 'lucide-react'

import { ApiClientError } from '../api/client'
import { eventsApi } from '../api/eventsApi'
import { useAuth } from '../context/AuthContext'
import { useCurrency } from '../context/CurrencyContext'
import { useI18n } from '../context/I18nContext'
import type { EventItem } from '../types'

interface BookingModalProps {
  event: EventItem
  onClose: () => void
  onBooked: (eventId: string, tickets: number) => void
}

export function BookingModal({ event, onClose, onBooked }: BookingModalProps) {
  const { token } = useAuth()
  const { t } = useI18n()
  const { formatPrice } = useCurrency()
  const [tickets, setTickets] = useState(1)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const clampQty = (next: number) =>
    Math.max(1, Math.min(event.seats_available, Math.floor(next) || 1))

  const total = formatPrice(tickets * Number(event.ticket_price))

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!token) return
    setError(null)
    setSubmitting(true)
    try {
      const booking = await eventsApi.bookTickets(token, event.id, tickets)
      onBooked(event.id, booking.tickets)
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Booking failed')
    } finally {
      setSubmitting(false)
    }
  }

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-zinc-950/60 p-4 backdrop-blur-xs sm:items-center sm:p-6">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="booking-modal-title"
        className="animate-fade-in my-auto max-h-[calc(100vh-2rem)] w-full max-w-lg overflow-y-auto rounded-2xl border border-zinc-200 bg-white p-6 shadow-xl dark:border-zinc-800 dark:bg-zinc-900"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="font-mono text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
              {event.event_code}
            </span>
            <h2 id="booking-modal-title" className="text-lg font-bold text-zinc-950 dark:text-zinc-50">
              {t.modalTitle}
            </h2>
            <p className="text-xs text-zinc-600 dark:text-zinc-400">{event.name}</p>
          </div>
          <button
            type="button"
            aria-label={t.cancelBtn}
            onClick={onClose}
            className="rounded-lg p-1 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl border border-zinc-200 bg-zinc-50 p-3 text-xs dark:border-zinc-800 dark:bg-zinc-950">
          <div>
            <span className="text-zinc-500">{t.unitPrice}</span>
            <p translate="no" className="font-mono font-bold tabular-nums">{formatPrice(event.ticket_price)}</p>
          </div>
          <div>
            <span className="text-zinc-500">{t.availableSeats}</span>
            <p className="font-mono font-bold tabular-nums">{event.seats_available}</p>
          </div>
        </div>

        {error && (
          <div role="alert" className="mt-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:text-rose-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="flex items-center justify-between">
            <label htmlFor="ticket-qty" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              {t.ticketQty}
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label={t.decreaseQty}
                onClick={() => setTickets((q) => clampQty(q - 1))}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <input
                id="ticket-qty"
                type="number"
                min={1}
                max={event.seats_available}
                value={tickets}
                onChange={(e) => setTickets(clampQty(Number(e.target.value)))}
                className="w-16 rounded-lg border border-zinc-300 bg-white py-1 text-center font-mono text-sm font-semibold tabular-nums dark:border-zinc-700 dark:bg-zinc-950"
              />
              <button
                type="button"
                aria-label={t.increaseQty}
                onClick={() => setTickets((q) => clampQty(q + 1))}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-zinc-200 pt-4 dark:border-zinc-800">
            <span className="text-xs font-semibold text-zinc-600 dark:text-zinc-400">{t.totalAmount}</span>
            <span translate="no" className="font-mono text-xl font-extrabold tabular-nums text-zinc-950 dark:text-zinc-50">
              {total}
            </span>
          </div>

          <div className="flex gap-2">
            <button type="button" onClick={onClose} className="flex-1 rounded-xl border border-zinc-200 px-4 py-2.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800">
              {t.cancelBtn}
            </button>
            <button type="submit" disabled={submitting} className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white transition-all hover:bg-emerald-500 active:scale-[0.98] disabled:opacity-60">
              {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>{t.confirmBooking}</span>
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  )
}
