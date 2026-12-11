import { useEffect, useState } from 'react'
import { CheckCircle2, Plus, QrCode } from 'lucide-react'

import { adminApi } from '../api/adminApi'
import { ApiClientError } from '../api/client'
import { eventsApi } from '../api/eventsApi'
import { useAuth } from '../context/AuthContext'
import { useI18n } from '../context/I18nContext'
import type { AdminAnalytics, EventItem } from '../types'
import { AdminAnalyticsStrip } from './AdminAnalyticsStrip'
import { AdminEventRow } from './AdminEventRow'
import { EventFormModal } from './EventFormModal'
import { PassVerifierModal } from './PassVerifierModal'

export function AdminPanel() {
  const { token } = useAuth()
  const { t } = useI18n()
  const [events, setEvents] = useState<EventItem[]>([])
  const [analytics, setAnalytics] = useState<AdminAnalytics | null>(null)
  const [loading, setLoading] = useState(() => Boolean(token))
  const [modalEvent, setModalEvent] = useState<EventItem | null | undefined>(undefined)
  const [verifyOpen, setVerifyOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [banner, setBanner] = useState<string | null>(null)

  const refreshAnalytics = (tok: string) => {
    void adminApi
      .getAnalytics(tok)
      .then((kpis) => {
        if (kpis && typeof kpis.occupancy_rate === 'number') setAnalytics(kpis)
      })
      .catch(() => null)
  }

  useEffect(() => {
    if (!token) return
    let active = true
    Promise.all([eventsApi.listAll(token), adminApi.getAnalytics(token).catch(() => null)])
      .then(([evList, kpis]) => {
        if (active) {
          setEvents(evList)
          if (kpis) setAnalytics(kpis)
        }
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
    if (token) refreshAnalytics(token)
  }

  const handleAddSeats = async (eventId: string, seats: number) => {
    if (!token) return
    setError(null)
    try {
      const updated = await eventsApi.addSeats(token, eventId, seats)
      setEvents((prev) => prev.map((ev) => (ev.id === eventId ? updated : ev)))
      setBanner(t.seatsAdded)
      refreshAnalytics(token)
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
      refreshAnalytics(token)
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Delete failed')
    }
  }

  const handleExportCsv = async (ev: EventItem) => {
    if (!token) return
    setError(null)
    try {
      await adminApi.downloadAttendeesCsv(token, ev.id, ev.event_code)
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Export failed')
    }
  }

  return (
    <div className="space-y-4">
      <AdminAnalyticsStrip analytics={analytics} />

      <div className="flex flex-wrap items-center justify-end gap-2">
        <button
          type="button"
          onClick={() => setVerifyOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-4 py-2 text-xs font-semibold text-zinc-900 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
        >
          <QrCode className="h-4 w-4 text-emerald-500" />
          <span>Verify Pass</span>
        </button>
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
              onExportCsv={handleExportCsv}
            />
          ))}
        </div>
      )}

      {modalEvent !== undefined && (
        <EventFormModal initialEvent={modalEvent} onClose={() => setModalEvent(undefined)} onSaved={handleSaved} />
      )}
      {verifyOpen && <PassVerifierModal onClose={() => setVerifyOpen(false)} />}
    </div>
  )
}
