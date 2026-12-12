import { useState, type FormEvent } from 'react'
import { Download, Pencil, Plus, Trash2 } from 'lucide-react'

import { useCurrency } from '../context/CurrencyContext'
import { useI18n } from '../context/I18nContext'
import type { EventItem } from '../types'

interface AdminEventRowProps {
  event: EventItem
  onEdit: (event: EventItem) => void
  onAddSeats: (eventId: string, seats: number) => Promise<void>
  onDelete: (eventId: string) => Promise<void>
  onExportCsv: (event: EventItem) => Promise<void>
}

export function AdminEventRow({
  event,
  onEdit,
  onAddSeats,
  onDelete,
  onExportCsv,
}: AdminEventRowProps) {
  const { t } = useI18n()
  const { formatPrice } = useCurrency()
  const [seatsInput, setSeatsInput] = useState('10')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [busy, setBusy] = useState(false)

  const handleAddSeats = async (e: FormEvent) => {
    e.preventDefault()
    const qty = Math.floor(Number(seatsInput))
    if (!qty || qty < 1) return
    setBusy(true)
    try {
      await onAddSeats(event.id, qty)
    } finally {
      setBusy(false)
    }
  }

  const handleDelete = async () => {
    setBusy(true)
    try {
      await onDelete(event.id)
    } finally {
      setBusy(false)
      setConfirmDelete(false)
    }
  }

  return (
    <div className="flex flex-col justify-between gap-4 rounded-2xl border border-zinc-200 bg-white p-4 lg:flex-row lg:items-center dark:border-zinc-800 dark:bg-zinc-900">
      <div className="min-w-0 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <span
            translate="no"
            className="rounded-md border border-zinc-200 bg-zinc-100 px-2 py-0.5 font-mono text-[11px] font-semibold dark:border-zinc-700 dark:bg-zinc-800"
          >
            {event.event_code}
          </span>
          <span className="text-xs font-medium capitalize text-zinc-500">{event.category}</span>
          <span
            translate="no"
            className="font-mono text-xs font-bold tabular-nums text-emerald-700 dark:text-emerald-400"
          >
            {formatPrice(event.ticket_price)}
          </span>
          <span className="font-mono text-xs text-zinc-600 dark:text-zinc-400">
            {event.seats_available} {t.seatsLeft}
          </span>
        </div>
        <h3 className="break-words text-sm font-bold text-zinc-950 dark:text-zinc-50">{event.name}</h3>
        <p className="break-words text-xs text-zinc-500">
          {event.venue} · {new Date(event.event_datetime).toLocaleString()}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <form onSubmit={handleAddSeats} className="flex items-center gap-1.5">
          <input
            aria-label={t.seatsToAdd}
            type="number"
            min={1}
            value={seatsInput}
            onChange={(e) => setSeatsInput(e.target.value)}
            className="w-16 rounded-lg border border-zinc-300 bg-white px-2 py-1.5 text-center font-mono text-xs dark:border-zinc-700 dark:bg-zinc-950"
          />
          <button type="submit" disabled={busy} className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 px-2.5 py-1.5 text-xs font-semibold hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800">
            <Plus className="h-3.5 w-3.5" />
            <span>{t.addSeatsBtn}</span>
          </button>
        </form>

        <button type="button" onClick={() => void onExportCsv(event)} className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 px-2.5 py-1.5 text-xs font-semibold hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800">
          <Download className="h-3.5 w-3.5" />
          <span>{t.csvBtn}</span>
        </button>

        <button type="button" onClick={() => onEdit(event)} className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 px-2.5 py-1.5 text-xs font-semibold hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800">
          <Pencil className="h-3.5 w-3.5" />
          <span>Edit</span>
        </button>

        {confirmDelete ? (
          <div className="flex items-center gap-1.5">
            <button type="button" disabled={busy} onClick={() => void handleDelete()} className="rounded-lg bg-rose-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-500">
              {t.confirmDelete}
            </button>
            <button type="button" onClick={() => setConfirmDelete(false)} className="rounded-lg border border-zinc-200 px-2 py-1.5 text-xs dark:border-zinc-700">
              {t.cancelBtn}
            </button>
          </div>
        ) : (
          <button type="button" onClick={() => setConfirmDelete(true)} className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-500/10 dark:text-rose-300">
            <Trash2 className="h-3.5 w-3.5" />
            <span>{t.deleteBtn}</span>
          </button>
        )}
      </div>
    </div>
  )
}
