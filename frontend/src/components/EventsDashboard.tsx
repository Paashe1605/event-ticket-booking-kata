import { useEffect, useState } from 'react'
import { CheckCircle2, TicketX } from 'lucide-react'

import { ApiClientError } from '../api/client'
import { eventsApi } from '../api/eventsApi'
import { useAuth } from '../context/AuthContext'
import { useI18n } from '../context/I18nContext'
import type { EventItem, EventSearchParams } from '../types'
import { BookingModal } from './BookingModal'
import { EventCard } from './EventCard'
import { EventSearchBar } from './EventSearchBar'

export function EventsDashboard() {
  const { token } = useAuth()
  const { t } = useI18n()
  const [events, setEvents] = useState<EventItem[]>([])
  const [loading, setLoading] = useState(() => Boolean(token))
  const [nowMs, setNowMs] = useState(() => Date.now())
  const [error, setError] = useState<string | null>(null)
  const [selected, setSelected] = useState<EventItem | null>(null)
  const [banner, setBanner] = useState<string | null>(null)

  useEffect(() => {
    if (!token) return
    let active = true
    eventsApi
      .listUpcoming(token)
      .then((data) => {
        if (active) {
          setEvents(data)
          setNowMs(Date.now())
        }
      })
      .catch((err) => {
        if (active) setError(err instanceof ApiClientError ? err.message : 'Failed to load events')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [token])

  const runQuery = async (fetcher: () => Promise<EventItem[]>) => {
    if (!token) return
    setLoading(true)
    setError(null)
    try {
      setEvents(await fetcher())
      setNowMs(Date.now())
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Request failed')
    } finally {
      setLoading(false)
    }
  }

  const handleBooked = (eventId: string, tickets: number) => {
    setEvents((prev) =>
      prev.map((ev) =>
        ev.id === eventId
          ? { ...ev, seats_available: Math.max(0, ev.seats_available - tickets) }
          : ev,
      ),
    )
    setSelected(null)
    setBanner(t.bookingSuccess)
  }

  return (
    <div className="space-y-6">
      <EventSearchBar
        onSearch={(filters: EventSearchParams) => void runQuery(() => eventsApi.search(token!, filters))}
        onReset={() => void runQuery(() => eventsApi.listUpcoming(token!))}
      />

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
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="h-52 animate-pulse rounded-2xl border border-zinc-200 bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900" />
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-300 bg-white py-14 text-center dark:border-zinc-800 dark:bg-zinc-900">
          <TicketX className="h-8 w-8 text-zinc-400" />
          <p className="mt-3 text-sm font-medium text-zinc-600 dark:text-zinc-400">{t.emptyEvents}</p>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {events.map((event) => (
            <EventCard key={event.id} event={event} nowMs={nowMs} onBook={setSelected} />
          ))}
        </div>
      )}

      {selected && (
        <BookingModal event={selected} onClose={() => setSelected(null)} onBooked={handleBooked} />
      )}
    </div>
  )
}
