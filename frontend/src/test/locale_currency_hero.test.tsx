import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import App from '../App'
import { detectRegionCurrency, localeProvider } from '../utils/currency'

function mockJson(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

const FUTURE_ISO = new Date(Date.now() + 7 * 86400 * 1000).toISOString()

afterEach(() => {
  cleanup()
  localStorage.clear()
  document.documentElement.lang = 'en'
  vi.unstubAllGlobals()
})

describe('Regional Currency, 8-Language Switcher & Monochrome Hero', () => {
  it('detectRegionCurrency maps regional timezones and locales accurately', () => {
    expect(detectRegionCurrency('Asia/Kolkata', 'en-IN')).toBe('INR')
    expect(detectRegionCurrency('Europe/Berlin', 'de-DE')).toBe('EUR')
    expect(detectRegionCurrency('Europe/London', 'en-GB')).toBe('GBP')
    expect(detectRegionCurrency('Asia/Tokyo', 'ja-JP')).toBe('JPY')
    expect(detectRegionCurrency('America/New_York', 'en-US')).toBe('USD')
  })

  it('auto-detects INR for Asia/Kolkata, switches currency live, and persists to localStorage', () => {
    localeProvider.getTimeZone = () => 'Asia/Kolkata'
    localeProvider.getLanguage = () => 'en-IN'
    vi.stubGlobal('fetch', vi.fn())

    render(<App />)

    expect(screen.getByTestId('hero-preview-price')).toHaveTextContent('₹')
    fireEvent.change(screen.getByLabelText(/currency/i), { target: { value: 'EUR' } })
    expect(screen.getByTestId('hero-preview-price')).toHaveTextContent('€')
    expect(localStorage.getItem('currency')).toBe('EUR')
  })

  it('filters 8 languages in LanguageDropdown, updates document lang, and marks event_code translate="no"', async () => {
    localStorage.setItem('token', 'jwt-user')
    vi.stubGlobal('fetch', vi.fn((url: string) => {
      if (url.includes('/api/auth/me')) {
        return Promise.resolve(mockJson(200, { id: 'u1', name: 'Alice', email: 'a@b.com', role: 'USER', created_at: FUTURE_ISO }))
      }
      return Promise.resolve(mockJson(200, [{
        id: 'e1', event_code: 'CONF-2026', name: 'Summit', venue: 'Hall',
        category: 'conference', event_datetime: FUTURE_ISO, ticket_price: '50.00', seats_available: 20,
      }]))
    }))

    render(<App />)
    await waitFor(() => expect(screen.getByText('CONF-2026')).toBeInTheDocument())
    expect(screen.getByText('CONF-2026')).toHaveAttribute('translate', 'no')

    fireEvent.click(screen.getByRole('button', { name: /language/i }))
    fireEvent.change(screen.getByLabelText(/search language/i), { target: { value: 'Marathi' } })
    fireEvent.click(screen.getByRole('option', { name: /मराठी/i }))

    expect(document.documentElement.lang).toBe('mr')
    expect(screen.getByRole('button', { name: /बाहेर पडा/i })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /language/i }))
    fireEvent.change(screen.getByLabelText(/search language/i), { target: { value: '日本語' } })
    fireEvent.click(screen.getByRole('option', { name: /日本語/i }))
    expect(document.documentElement.lang).toBe('ja')
  })

  it('shows LocaleSuggestionBanner for mismatched browser locale, accepts or dismisses cleanly', () => {
    localeProvider.getLanguage = () => 'gu-IN'
    vi.stubGlobal('fetch', vi.fn())

    const { unmount } = render(<App />)
    expect(screen.getByText(/ગુજરાતી/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /^switch$/i }))
    expect(document.documentElement.lang).toBe('gu')
    expect(screen.queryByRole('button', { name: /^switch$/i })).not.toBeInTheDocument()
    unmount()

    localStorage.clear()
    localeProvider.getLanguage = () => 'gu-IN'
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: /dismiss/i }))
    expect(screen.queryByRole('button', { name: /^switch$/i })).not.toBeInTheDocument()
    expect(localStorage.getItem('lang_suggestion_dismissed')).toBe('true')
  })
})
