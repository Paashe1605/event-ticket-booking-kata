import { useEffect, useRef, useState, type FormEvent } from 'react'
import { createPortal } from 'react-dom'
import { Camera, CheckCircle2, Loader2, ShieldAlert, X } from 'lucide-react'

import { bookingsApi } from '../api/bookingsApi'
import { ApiClientError } from '../api/client'
import { useAuth } from '../context/AuthContext'
import type { PassVerificationResult } from '../types'

interface BarcodeDetectorLike {
  detect: (source: HTMLVideoElement) => Promise<{ rawValue: string }[]>
}

export function PassVerifierModal({ onClose }: { onClose: () => void }) {
  const { token } = useAuth()
  const [passToken, setPassToken] = useState('')
  const [loading, setLoading] = useState(false)
  const [scanning, setScanning] = useState(false)
  const [scanMsg, setScanMsg] = useState<string | null>(null)
  const [result, setResult] = useState<PassVerificationResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const timerRef = useRef<number | null>(null)

  const stopCamera = () => {
    if (timerRef.current) window.clearInterval(timerRef.current)
    timerRef.current = null
    streamRef.current?.getTracks().forEach((tr) => tr.stop())
    streamRef.current = null
    setScanning(false)
  }

  useEffect(() => () => stopCamera(), [])

  const verifyValue = async (rawToken: string) => {
    if (!token || !rawToken.trim()) return
    setLoading(true)
    setError(null)
    try {
      setResult(await bookingsApi.verifyPass(token, rawToken.trim()))
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Verification failed')
    } finally {
      setLoading(false)
    }
  }

  const startScanner = async () => {
    const DetectorCtor = (window as unknown as { BarcodeDetector?: new (o: { formats: string[] }) => BarcodeDetectorLike }).BarcodeDetector
    if (!DetectorCtor || !navigator.mediaDevices?.getUserMedia) {
      setScanMsg('Camera QR scan is unavailable in this browser. Paste pass token below.')
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
      streamRef.current = stream
      setScanning(true)
      setScanMsg(null)
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await videoRef.current.play()
      }
      const detector = new DetectorCtor({ formats: ['qr_code'] })
      timerRef.current = window.setInterval(async () => {
        if (!videoRef.current) return
        const codes = await detector.detect(videoRef.current).catch(() => [])
        if (codes[0]?.rawValue) {
          setPassToken(codes[0].rawValue)
          stopCamera()
          void verifyValue(codes[0].rawValue)
        }
      }, 350)
    } catch {
      setScanMsg('Unable to access camera. Paste pass token manually.')
      stopCamera()
    }
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    void verifyValue(passToken)
  }

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-zinc-950/60 p-4 backdrop-blur-xs sm:items-center sm:p-6">
      <div role="dialog" aria-modal="true" aria-labelledby="verify-pass-title" className="animate-fade-in my-auto max-h-[calc(100vh-2rem)] w-full max-w-lg overflow-y-auto rounded-2xl border border-zinc-200 bg-white p-6 shadow-xl dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex items-center justify-between">
          <h2 id="verify-pass-title" className="text-lg font-bold text-zinc-950 dark:text-zinc-50">Verify Digital Pass</h2>
          <button type="button" aria-label="Close" onClick={onClose} className="rounded-lg p-1 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"><X className="h-4 w-4" /></button>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" onClick={scanning ? stopCamera : () => void startScanner()} className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-300 px-3 py-2 text-xs font-semibold hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800">
            <Camera className="h-3.5 w-3.5 text-emerald-500" />
            <span>{scanning ? 'Stop Camera' : 'Scan QR (Camera)'}</span>
          </button>
          {scanMsg && <p className="text-xs text-amber-600 dark:text-amber-400">{scanMsg}</p>}
        </div>

        {scanning && <video ref={videoRef} muted playsInline className="mt-3 h-44 w-full rounded-xl bg-zinc-950 object-cover" />}

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <div>
            <label htmlFor="verify-token-input" className="block text-[11px] font-semibold text-zinc-600 dark:text-zinc-400">Pass Token</label>
            <textarea id="verify-token-input" rows={3} value={passToken} onChange={(e) => setPassToken(e.target.value)} placeholder="Paste signed pass token..." className="mt-1 w-full rounded-xl border border-zinc-300 bg-white p-3 font-mono text-xs dark:border-zinc-700 dark:bg-zinc-950" />
          </div>
          <button type="submit" disabled={loading} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-60">
            {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            <span>Verify</span>
          </button>
        </form>

        {error && <div role="alert" className="mt-4 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs font-medium text-rose-700 dark:text-rose-300">{error}</div>}
        {result && (
          <div className={`mt-4 rounded-xl border p-4 text-xs ${result.valid ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200' : 'border-rose-500/40 bg-rose-500/10 text-rose-800 dark:text-rose-200'}`}>
            <div className="flex items-center gap-2 font-bold">
              {result.valid ? <CheckCircle2 className="h-4 w-4 text-emerald-500" /> : <ShieldAlert className="h-4 w-4 text-rose-500" />}
              <span>{result.valid ? 'Valid Pass' : 'Invalid / Cancelled'} — {result.reason}</span>
            </div>
            {result.booking_id && (
              <p className="mt-2 font-mono text-[11px]">
                {result.event_code} · {result.event_name} · {result.attendee_name} ({result.tickets} tickets, {result.status})
              </p>
            )}
          </div>
        )}
      </div>
    </div>,
    document.body,
  )
}
