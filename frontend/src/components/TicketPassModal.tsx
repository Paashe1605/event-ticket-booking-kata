import { useState } from 'react'
import { createPortal } from 'react-dom'
import { Check, Copy, ExternalLink, Printer, X } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'

import { useCurrency } from '../context/CurrencyContext'
import { useI18n } from '../context/I18nContext'
import type { BookingPass } from '../types'
import { EventMediaBanner } from './EventMediaBanner'

interface TicketPassModalProps {
  pass: BookingPass
  onClose: () => void
}

export function TicketPassModal({ pass, onClose }: TicketPassModalProps) {
  const { t } = useI18n()
  const { formatPrice } = useCurrency()
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(pass.pass_token)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      setCopied(false)
    }
  }

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-zinc-950/70 p-4 backdrop-blur-xs sm:items-center sm:p-6">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="ticket-pass-title"
        className="printable-pass animate-fade-in my-auto max-h-[calc(100vh-2rem)] w-full max-w-md overflow-y-auto rounded-2xl border border-zinc-200 bg-white shadow-2xl dark:border-zinc-800 dark:bg-zinc-900"
      >
        <div className="relative">
          <EventMediaBanner
            category={pass.event_category}
            eventName={pass.event_name}
            bannerUrl={pass.banner_url}
            logoUrl={pass.logo_url}
            tall
          />
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="no-print absolute top-3 right-3 rounded-lg bg-zinc-950/60 p-1.5 text-white hover:bg-zinc-950"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span
                translate="no"
                className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[11px] font-semibold text-emerald-700 dark:text-emerald-300"
              >
                {pass.event_code}
              </span>
              <h2 id="ticket-pass-title" className="mt-2 text-lg font-extrabold text-zinc-950 dark:text-zinc-50">
                {pass.event_name}
              </h2>
              <p className="text-xs text-zinc-500">{new Date(pass.event_datetime).toLocaleString()}</p>
            </div>
            <span className="font-mono text-xs font-bold text-zinc-900 dark:text-zinc-100">
              {pass.tickets} {pass.tickets === 1 ? 'Ticket' : 'Tickets'}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2 rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-xs dark:border-zinc-800 dark:bg-zinc-950">
            <span className="font-medium text-zinc-700 dark:text-zinc-300">{pass.event_venue}</span>
            <a
              href={pass.maps_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex shrink-0 items-center gap-1 font-mono text-[11px] font-semibold text-emerald-600 hover:underline dark:text-emerald-400"
            >
              <span>{t.openInMaps}</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>

          <div className="grid grid-cols-2 gap-3 border-y border-dashed border-zinc-200 py-3 text-xs dark:border-zinc-800">
            <div>
              <p className="text-[11px] text-zinc-500">Attendee</p>
              <p className="font-semibold text-zinc-950 dark:text-zinc-50">{pass.attendee_name}</p>
              <p className="truncate text-[11px] text-zinc-500">{pass.attendee_email}</p>
            </div>
            <div className="text-right">
              <p className="text-[11px] text-zinc-500">{t.totalPaid}</p>
              <p translate="no" className="font-mono text-base font-extrabold tabular-nums text-zinc-950 dark:text-zinc-50">
                {formatPrice(pass.total_price)}
              </p>
            </div>
          </div>

          <div className="flex flex-col items-center gap-2 rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800">
            <QRCodeSVG value={pass.pass_token} size={132} />
            <span translate="no" className="font-mono text-xs font-bold tracking-wider text-zinc-900">
              {pass.pass_code}
            </span>
          </div>

          <div className="no-print flex gap-2">
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-zinc-200 px-3 py-2.5 text-xs font-semibold hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copied ? t.copied : t.copyPassToken}</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2.5 text-xs font-semibold text-white hover:bg-emerald-500"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>{t.downloadPdf}</span>
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  )
}
