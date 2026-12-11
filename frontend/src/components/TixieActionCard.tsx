import { useState } from 'react'
import { ArrowRight, CheckCircle2, Loader2, Sparkles, Ticket } from 'lucide-react'

import { ApiClientError } from '../api/client'
import { eventsApi } from '../api/eventsApi'
import { useAuth } from '../context/AuthContext'
import { useCurrency } from '../context/CurrencyContext'
import type { AssistantAction, EventPayload } from '../types'

interface TixieActionCardProps {
  action: AssistantAction
  onBookingConfirmed: () => void
  onPrefillEvent: (draft: Partial<EventPayload>) => void
  onNavigate: (tab: 'events' | 'bookings' | 'admin') => void
}

export function TixieActionCard({
  action,
  onBookingConfirmed,
  onPrefillEvent,
  onNavigate,
}: TixieActionCardProps) {
  const { token } = useAuth()
  const { formatPrice } = useCurrency()
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleBookConfirm = async () => {
    if (!token) return
    setBusy(true)
    setError(null)
    try {
      await eventsApi.bookTickets(token, String(action.payload.event_id), Number(action.payload.tickets))
      setDone(true)
      onBookingConfirmed()
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Booking failed')
    } finally {
      setBusy(false)
    }
  }

  if (action.type === 'book_tickets') {
    return (
      <div className="mt-2 rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3 text-xs">
        <div className="flex items-center justify-between gap-2">
          <span className="font-semibold text-zinc-950 dark:text-zinc-50">
            {String(action.payload.event_name)}
          </span>
          <span translate="no" className="rounded border border-zinc-200 bg-white px-1.5 py-0.5 font-mono text-[10px] font-semibold dark:border-zinc-700 dark:bg-zinc-900">
            {String(action.payload.event_code)}
          </span>
        </div>
        <div className="mt-1.5 flex items-center justify-between text-zinc-600 dark:text-zinc-400">
          <span>{String(action.payload.tickets)} ticket(s)</span>
          <strong translate="no" className="font-mono text-zinc-950 dark:text-zinc-50">
            {formatPrice(String(action.payload.total_price))}
          </strong>
        </div>
        {error && <p role="alert" className="mt-2 text-[11px] font-medium text-rose-600 dark:text-rose-400">{error}</p>}
        {done ? (
          <p className="mt-2 inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-300">
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>Booking confirmed!</span>
          </p>
        ) : (
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleBookConfirm()}
            className="mt-2.5 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 font-semibold text-white hover:bg-emerald-500 disabled:opacity-60"
          >
            {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Ticket className="h-3.5 w-3.5" />}
            <span>{action.label}</span>
          </button>
        )}
      </div>
    )
  }

  if (action.type === 'prefill_event') {
    const draft: Partial<EventPayload> = {
      event_code: String(action.payload.event_code ?? ''),
      name: String(action.payload.name ?? ''),
      venue: String(action.payload.venue ?? ''),
      category: String(action.payload.category ?? 'conference'),
      ticket_price: Number(action.payload.ticket_price ?? 50),
      seats_available: Number(action.payload.seats_available ?? 100),
    }
    return (
      <button
        type="button"
        onClick={() => onPrefillEvent(draft)}
        className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500"
      >
        <Sparkles className="h-3.5 w-3.5" />
        <span>{action.label}</span>
      </button>
    )
  }

  const target = action.payload.tab as 'events' | 'bookings' | 'admin'
  return (
    <button
      type="button"
      onClick={() => onNavigate(target)}
      className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-900 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
    >
      <span>{action.label}</span>
      <ArrowRight className="h-3.5 w-3.5" />
    </button>
  )
}
