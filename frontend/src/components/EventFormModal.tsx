import { useState, type FormEvent } from 'react'
import { createPortal } from 'react-dom'
import { Loader2, Sparkles, X } from 'lucide-react'

import { ApiClientError } from '../api/client'
import { eventsApi } from '../api/eventsApi'
import { useAuth } from '../context/AuthContext'
import { useI18n } from '../context/I18nContext'
import type { EventItem, EventPayload } from '../types'
import { DateTimePicker } from './DateTimePicker'

interface EventFormModalProps {
  initialEvent: EventItem | null
  initialDraft?: Partial<EventPayload> | null
  onClose: () => void
  onSaved: (saved: EventItem, isEdit: boolean) => void
}

const PREFIX_MAP: Record<string, string> = {
  concert: 'CONC', conference: 'CONF', sports: 'SPRT', theatre: 'THTR',
}

function generateEventCode(category: string): string {
  const prefix = PREFIX_MAP[category] || 'EVNT'
  const year = new Date().getFullYear()
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  const suffix = Array.from({ length: 4 }, () => chars[Math.floor(Math.random() * chars.length)]).join('')
  return `${prefix}-${year}-${suffix}`
}

function toLocalInput(iso: string): string {
  const d = new Date(iso)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export function EventFormModal({ initialEvent, initialDraft, onClose, onSaved }: EventFormModalProps) {
  const { token } = useAuth()
  const { t } = useI18n()
  const isEdit = Boolean(initialEvent)

  const [eventCode, setEventCode] = useState(initialEvent?.event_code ?? initialDraft?.event_code ?? '')
  const [name, setName] = useState(initialEvent?.name ?? initialDraft?.name ?? '')
  const [venue, setVenue] = useState(initialEvent?.venue ?? initialDraft?.venue ?? '')
  const [category, setCategory] = useState(initialEvent?.category ?? initialDraft?.category ?? 'conference')
  const [eventDatetime, setEventDatetime] = useState(initialEvent ? toLocalInput(initialEvent.event_datetime) : '')
  const [ticketPrice, setTicketPrice] = useState(String(initialEvent?.ticket_price ?? initialDraft?.ticket_price ?? '0'))
  const [seatsAvailable, setSeatsAvailable] = useState(
    String(initialEvent?.seats_available ?? initialDraft?.seats_available ?? 50),
  )
  const [bannerUrl, setBannerUrl] = useState(initialEvent?.banner_url ?? '')
  const [logoUrl, setLogoUrl] = useState(initialEvent?.logo_url ?? '')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!token) return
    if (!eventCode.trim() || !name.trim() || !venue.trim() || !eventDatetime) {
      setError('All required fields must be completed.')
      return
    }
    setError(null)
    setSubmitting(true)
    const payload: EventPayload = {
      event_code: eventCode.trim().toUpperCase(),
      name: name.trim(),
      venue: venue.trim(),
      category,
      event_datetime: new Date(eventDatetime).toISOString(),
      ticket_price: Number(ticketPrice),
      seats_available: Number(seatsAvailable),
      banner_url: bannerUrl.trim() || null,
      logo_url: logoUrl.trim() || null,
    }
    try {
      const saved = initialEvent
        ? await eventsApi.update(token, initialEvent.id, payload)
        : await eventsApi.create(token, payload)
      onSaved(saved, isEdit)
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Save failed')
    } finally {
      setSubmitting(false)
    }
  }

  const inputCls = 'mt-1 w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-950 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-50'
  const labelCls = 'block text-[11px] font-semibold text-zinc-600 dark:text-zinc-400'

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-zinc-950/60 p-4 backdrop-blur-xs sm:items-center sm:p-6">
      <div role="dialog" aria-modal="true" aria-labelledby="event-form-title" className="animate-fade-in my-auto max-h-[calc(100vh-2rem)] w-full max-w-lg overflow-y-auto rounded-2xl border border-zinc-200 bg-white p-6 shadow-xl dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex items-center justify-between">
          <h2 id="event-form-title" className="text-lg font-bold text-zinc-950 dark:text-zinc-50">{isEdit ? t.editEvent : t.addEvent}</h2>
          <button type="button" aria-label={t.cancelBtn} onClick={onClose} className="rounded-lg p-1 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"><X className="h-4 w-4" /></button>
        </div>
        {error && <div role="alert" className="mt-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:text-rose-300">{error}</div>}
        <form onSubmit={handleSubmit} className="mt-4 grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="ev-code" className={labelCls}>{t.eventCode}</label>
            <div className="mt-1 flex gap-1.5">
              <input id="ev-code" type="text" value={eventCode} onChange={(e) => setEventCode(e.target.value)} className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 font-mono text-xs uppercase text-zinc-950 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-50" />
              <button type="button" onClick={() => setEventCode(generateEventCode(category))} className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-zinc-300 px-2.5 py-2 text-[11px] font-semibold hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800">
                <Sparkles className="h-3 w-3 text-emerald-500" />
                <span>{t.generateCode}</span>
              </button>
            </div>
          </div>
          <div>
            <label htmlFor="ev-category" className={labelCls}>{t.filterCategory}</label>
            <select id="ev-category" value={category} onChange={(e) => setCategory(e.target.value)} className={inputCls}>
              <option value="concert">{t.catConcert}</option><option value="conference">{t.catConference}</option>
              <option value="sports">{t.catSports}</option><option value="theatre">{t.catTheatre}</option>
            </select>
          </div>
          <div className="sm:col-span-2"><label htmlFor="ev-name" className={labelCls}>{t.eventNameField}</label><input id="ev-name" type="text" value={name} onChange={(e) => setName(e.target.value)} className={inputCls} /></div>
          <div className="sm:col-span-2"><label htmlFor="ev-venue" className={labelCls}>{t.filterVenue}</label><input id="ev-venue" type="text" value={venue} onChange={(e) => setVenue(e.target.value)} className={inputCls} /></div>
          <div className="sm:col-span-2"><label htmlFor="ev-dt" className={labelCls}>{t.eventDateTime}</label><DateTimePicker id="ev-dt" value={eventDatetime} onChange={setEventDatetime} /></div>
          <div><label htmlFor="ev-price" className={labelCls}>{t.eventPrice}</label><input id="ev-price" type="number" min="0" step="0.01" value={ticketPrice} onChange={(e) => setTicketPrice(e.target.value)} className={inputCls} /></div>
          <div><label htmlFor="ev-seats" className={labelCls}>{t.eventSeats}</label><input id="ev-seats" type="number" min="0" value={seatsAvailable} onChange={(e) => setSeatsAvailable(e.target.value)} className={inputCls} /></div>
          <div><label htmlFor="ev-banner" className={labelCls}>Banner Image URL</label><input id="ev-banner" type="url" placeholder="https://..." value={bannerUrl} onChange={(e) => setBannerUrl(e.target.value)} className={inputCls} /></div>
          <div><label htmlFor="ev-logo" className={labelCls}>Logo Image URL</label><input id="ev-logo" type="url" placeholder="https://..." value={logoUrl} onChange={(e) => setLogoUrl(e.target.value)} className={inputCls} /></div>
          <div className="mt-2 flex gap-2 sm:col-span-2">
            <button type="button" onClick={onClose} className="flex-1 rounded-xl border border-zinc-200 px-4 py-2.5 text-xs font-semibold dark:border-zinc-700">{t.cancelBtn}</button>
            <button type="submit" disabled={submitting} className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-60">
              {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}<span>{t.saveEvent}</span>
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  )
}
