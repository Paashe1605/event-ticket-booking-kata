import { useState, type FormEvent } from 'react'
import { createPortal } from 'react-dom'
import { Loader2, Send, Sparkles, X } from 'lucide-react'

import { assistantApi } from '../api/assistantApi'
import { ApiClientError } from '../api/client'
import { useAuth } from '../context/AuthContext'
import { useI18n } from '../context/I18nContext'
import type { AssistantReply, EventPayload, UserRole } from '../types'
import { TixieActionCard } from './TixieActionCard'

interface ChatItem { id: string; role: 'user' | 'assistant'; text: string; reply?: AssistantReply }

interface TixieWidgetProps {
  userRole: UserRole
  onBookingConfirmed: () => void
  onPrefillEvent: (draft: Partial<EventPayload>) => void
  onNavigate: (tab: 'events' | 'bookings' | 'admin') => void
}

const USER_CHIPS = ['Show upcoming events', 'My bookings', 'How do I download my pass?']
const ADMIN_CHIPS = ['Event analytics report', 'Create conference event Tech Summit at Pune', 'How does QR pass verification work?']

export function TixieWidget({ userRole, onBookingConfirmed, onPrefillEvent, onNavigate }: TixieWidgetProps) {
  const { token } = useAuth()
  const { lang } = useI18n()
  const [open, setOpen] = useState(false)
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [items, setItems] = useState<ChatItem[]>([])
  const chips = userRole === 'ADMIN' ? ADMIN_CHIPS : USER_CHIPS

  const sendMessage = async (text: string) => {
    const trimmed = text.trim()
    if (!trimmed || !token || sending) return
    setItems((prev) => [...prev, { id: `${Date.now()}-u`, role: 'user', text: trimmed }])
    setInput('')
    setSending(true)
    try {
      const reply = await assistantApi.chat(token, trimmed, lang)
      setItems((prev) => [...prev, { id: `${Date.now()}-a`, role: 'assistant', text: reply.message, reply }])
    } catch (err) {
      const msg = err instanceof ApiClientError ? err.message : 'Unable to reach Tixie right now.'
      setItems((prev) => [...prev, { id: `${Date.now()}-e`, role: 'assistant', text: msg }])
    } finally {
      setSending(false)
    }
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    void sendMessage(input)
  }

  return createPortal(
    <div className="no-print fixed right-3 bottom-3 z-40 flex flex-col items-end gap-2 sm:right-6 sm:bottom-6">
      {open && (
        <section aria-label="Tixie Concierge" className="animate-fade-in flex h-[28rem] max-h-[calc(100vh-5.5rem)] w-[calc(100vw-1.5rem)] max-w-sm flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-2xl dark:border-zinc-800 dark:bg-zinc-900">
          <header className="flex items-start justify-between border-b border-zinc-200 bg-zinc-50 px-4 py-3 dark:border-zinc-800 dark:bg-zinc-950">
            <div>
              <div className="flex items-center gap-1.5">
                <Sparkles className="h-4 w-4 text-emerald-500" />
                <h2 className="text-sm font-bold text-zinc-950 dark:text-zinc-50">Tixie</h2>
                <span className="rounded bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">LIVE DB</span>
              </div>
              <p className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                Searches live events, drafts bookings/events, and answers pass questions safely.
              </p>
            </div>
            <button type="button" aria-label="Close Tixie" onClick={() => setOpen(false)} className="rounded-lg p-1 text-zinc-500 hover:bg-zinc-200/70 dark:hover:bg-zinc-800">
              <X className="h-4 w-4" />
            </button>
          </header>

          <div className="flex-1 space-y-3 overflow-y-auto p-3.5 text-xs">
            {items.length === 0 && (
              <div className="flex flex-wrap gap-1.5">
                {chips.map((chip) => (
                  <button key={chip} type="button" onClick={() => void sendMessage(chip)} className="rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-left text-[11px] font-medium text-zinc-700 hover:border-emerald-500/50 hover:text-zinc-950 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:text-zinc-50">
                    {chip}
                  </button>
                ))}
              </div>
            )}
            {items.map((item) => (
              <div key={item.id} className={item.role === 'user' ? 'flex justify-end' : 'flex justify-start'}>
                <div className={`max-w-[88%] rounded-xl px-3 py-2 ${item.role === 'user' ? 'bg-zinc-950 text-white dark:bg-zinc-100 dark:text-zinc-950' : 'border border-zinc-200 bg-zinc-50 text-zinc-800 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-200'}`}>
                  <p className="leading-relaxed">{item.text}</p>
                  {item.reply && item.reply.sources.length > 0 && (
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {item.reply.sources.map((src) => (
                        <span key={src} translate="no" className="rounded bg-zinc-200/80 px-1.5 py-0.5 font-mono text-[10px] text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">{src}</span>
                      ))}
                    </div>
                  )}
                  {item.reply?.action && (
                    <TixieActionCard action={item.reply.action} onBookingConfirmed={onBookingConfirmed} onPrefillEvent={onPrefillEvent} onNavigate={onNavigate} />
                  )}
                </div>
              </div>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="flex items-center gap-2 border-t border-zinc-200 p-2.5 dark:border-zinc-800">
            <input type="text" aria-label="Ask Tixie" placeholder="Ask Tixie anything..." value={input} onChange={(e) => setInput(e.target.value)} className="flex-1 rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-950 placeholder:text-zinc-400 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-50" />
            <button type="submit" aria-label="Send" disabled={sending || !input.trim()} className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-600 text-white hover:bg-emerald-500 disabled:opacity-50">
              {sending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
            </button>
          </form>
        </section>
      )}

      <button type="button" title="Ask Tixie · Live Concierge" onClick={() => setOpen((v) => !v)} className="inline-flex items-center gap-2 rounded-full border border-emerald-500/40 bg-zinc-950 px-4 py-2.5 text-xs font-semibold text-white shadow-lg transition hover:bg-zinc-900 dark:bg-emerald-600 dark:hover:bg-emerald-500">
        <Sparkles className="h-4 w-4 text-emerald-400 dark:text-white" />
        <span>Tixie</span>
        <span className="hidden rounded-full bg-emerald-500/20 px-1.5 py-0.5 font-mono text-[10px] text-emerald-300 sm:inline dark:bg-white/20 dark:text-white">Live Concierge</span>
      </button>
    </div>,
    document.body,
  )
}
