import { useEffect, useState } from 'react'
import { CheckCircle2, Plus } from 'lucide-react'

import { ApiClientError } from '../api/client'
import { eventsApi } from '../api/eventsApi'
import { useAuth } from '../context/AuthContext'
import { useI18n } from '../context/I18nContext'
import type { EventItem } from '../types'
import { AdminEventRow } from './AdminEventRow'
import { EventFormModal } from './EventFormModal'

export function AdminPanel() {
  const { token } = useAuth()
  const { t } = useI18n()
  const [events, setEvents] = useState<EventItem[]>([])
  const [loading, setLoading] = useState(() => Boolean(token))
  const [modalEvent, setModalEvent] = useState<EventItem | null | undefined>(undefined)
  const [error, setError] = useState<string | null>(null)
  const [banner, setBanner] = useState<string | null>(null)

  useEffect(() => {
    if (!token) return
    let active = true
    eventsApi
      .listAll(token)
      .then((data) => {
        if (active) setEvents(data)
      })
      .catch((err) => {
        if (active) setError(err instanceof ApiClientError ? err.message : 'Failed to load catalog')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [token])

  const handleSaved = (saved: EventItem, isEdit: boolean) => {
    setEvents((prev) =>
      isEdit ? prev.map((ev) => (ev.id === saved.id ? saved : ev)) : [saved, ...prev],
    )
    setModalEvent(undefined)
    setError(null)
    setBanner(isEdit ? t.eventUpdated : t.eventCreated)
  }

  const handleAddSeats = async (eventId: string, seats: number) => {
    if (!token) return
    setError(null)
    try {
      const updated = await eventsApi.addSeats(token, eventId, seats)
      setEvents((prev) => prev.map((ev) => (ev.id === eventId ? updated : ev)))
      setBanner(t.seatsAdded)
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to add seats')
    }
  }

  const handleDelete = async (eventId: string) => {
    if (!token) return
    setError(null)
    try {
      await eventsApi.remove(token, eventId)
      setEvents((prev) => prev.filter((ev) => ev.id !== eventId))
      setBanner(t.eventDeleted)
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Delete failed')
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-end">
        <button
          type="button"
          onClick={() => setModalEvent(null)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition-all hover:bg-emerald-500 active:scale-[0.98]"
        >
          <Plus className="h-4 w-4" />
          <span>{t.addEvent}</span>
        </button>
      </div>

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
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-24 animate-pulse rounded-2xl border border-zinc-200 bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900" />
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-300 bg-white p-10 text-center text-sm text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900">
          {t.noEventsAdmin}
        </div>
      ) : (
        <div className="space-y-3">
          {events.map((ev) => (
            <AdminEventRow
              key={ev.id}
              event={ev}
              onEdit={(item) => setModalEvent(item)}
              onAddSeats={handleAddSeats}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}

      {modalEvent !== undefined && (
        <EventFormModal
          initialEvent={modalEvent}
          onClose={() => setModalEvent(undefined)}
          onSaved={handleSaved}
        />
      )}
    </div>
  )
}
