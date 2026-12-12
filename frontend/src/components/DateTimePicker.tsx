import { useState } from 'react'
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react'

interface DateTimePickerProps {
  id: string
  value: string
  onChange: (next: string) => void
}

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']
const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'))
const BASE_MINUTES = ['00', '15', '30', '45']

function pad(n: number): string {
  return String(n).padStart(2, '0')
}

function toLocalStr(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function addDaysAt(days: number, hour: number, minute: number): string {
  const d = new Date()
  d.setDate(d.getDate() + days)
  d.setHours(hour, minute, 0, 0)
  return toLocalStr(d)
}

export function DateTimePicker({ id, value, onChange }: DateTimePickerProps) {
  const parsed = value ? new Date(value) : null
  const [open, setOpen] = useState(false)
  const [view, setView] = useState(() => {
    const base = parsed && !Number.isNaN(parsed.getTime()) ? parsed : new Date()
    return { year: base.getFullYear(), month: base.getMonth() }
  })

  const [datePart, timePart] = value ? value.split('T') : ['', '18:00']
  const [hour = '18', minute = '00'] = (timePart || '18:00').split(':')
  const minutes = BASE_MINUTES.includes(minute) ? BASE_MINUTES : [...BASE_MINUTES, minute].sort()
  const [todayStr] = useState(() => toLocalStr(new Date()).slice(0, 10))
  const firstWeekday = new Date(view.year, view.month, 1).getDay()
  const daysInMonth = new Date(view.year, view.month + 1, 0).getDate()
  const monthLabel = new Date(view.year, view.month, 1).toLocaleString(undefined, { month: 'long', year: 'numeric' })

  const shiftMonth = (delta: number) => {
    const next = new Date(view.year, view.month + delta, 1)
    setView({ year: next.getFullYear(), month: next.getMonth() })
  }

  const pickDay = (day: number) => onChange(`${view.year}-${pad(view.month + 1)}-${pad(day)}T${hour}:${minute}`)
  const pickTime = (nextH: string, nextM: string) => onChange(`${datePart || todayStr}T${nextH}:${nextM}`)
  const display = parsed && !Number.isNaN(parsed.getTime()) ? parsed.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : 'Select date & time'

  return (
    <div className="relative mt-1">
      <button
        id={id}
        type="button"
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between rounded-xl border border-zinc-300 bg-white px-3 py-2 text-left text-xs text-zinc-950 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-50"
      >
        <span className={value ? '' : 'text-zinc-400'}>{display}</span>
        <Calendar className="h-3.5 w-3.5 text-zinc-500" />
      </button>

      {open && (
        <div className="mt-2 max-w-full overflow-x-auto rounded-xl border border-zinc-200 bg-zinc-50 p-3 dark:border-zinc-700 dark:bg-zinc-950">
          <div className="flex items-center justify-between">
            <button type="button" aria-label="Previous month" onClick={() => shiftMonth(-1)} className="rounded-lg p-1 hover:bg-zinc-200 dark:hover:bg-zinc-800">
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100">{monthLabel}</span>
            <button type="button" aria-label="Next month" onClick={() => shiftMonth(1)} className="rounded-lg p-1 hover:bg-zinc-200 dark:hover:bg-zinc-800">
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-2 flex flex-wrap gap-1.5">
            {([['Tomorrow 10:00', 1, 10], ['+3 Days 18:00', 3, 18], ['+7 Days 19:00', 7, 19]] as const).map(([label, d, h]) => (
              <button key={label} type="button" onClick={() => onChange(addDaysAt(d, h, 0))} className="rounded-md border border-zinc-200 bg-white px-2 py-1 text-[10px] font-semibold hover:border-emerald-500/50 dark:border-zinc-700 dark:bg-zinc-900">
                {label}
              </button>
            ))}
          </div>

          <div className="mt-2 grid grid-cols-7 gap-1 text-center text-[10px] font-semibold text-zinc-500">
            {WEEKDAYS.map((w) => <span key={w}>{w}</span>)}
          </div>
          <div className="mt-1 grid grid-cols-7 gap-1 text-center font-mono text-xs">
            {Array.from({ length: firstWeekday }).map((_, i) => <span key={`e-${i}`} />)}
            {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((day) => {
              const isoDay = `${view.year}-${pad(view.month + 1)}-${pad(day)}`
              const selected = isoDay === datePart
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => pickDay(day)}
                  className={`rounded-lg py-1 ${selected ? 'bg-emerald-600 font-bold text-white' : isoDay === todayStr ? 'ring-1 ring-emerald-500/60 hover:bg-zinc-200 dark:hover:bg-zinc-800' : 'hover:bg-zinc-200 dark:hover:bg-zinc-800'}`}
                >
                  {day}
                </button>
              )
            })}
          </div>

          <div className="mt-3 flex items-center justify-between gap-2 border-t border-zinc-200 pt-2.5 dark:border-zinc-800">
            <div className="flex items-center gap-1.5 font-mono text-xs">
              <select aria-label="Hour" value={hour} onChange={(e) => pickTime(e.target.value, minute)} className="rounded-lg border border-zinc-300 bg-white px-2 py-1 dark:border-zinc-700 dark:bg-zinc-900">
                {HOURS.map((h) => <option key={h} value={h}>{h}</option>)}
              </select>
              <span>:</span>
              <select aria-label="Minute" value={minute} onChange={(e) => pickTime(hour, e.target.value)} className="rounded-lg border border-zinc-300 bg-white px-2 py-1 dark:border-zinc-700 dark:bg-zinc-900">
                {minutes.map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
            </div>
            <button type="button" onClick={() => setOpen(false)} className="rounded-lg bg-zinc-900 px-2.5 py-1 text-[11px] font-semibold text-white dark:bg-zinc-100 dark:text-zinc-950">
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
