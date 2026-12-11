import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import App from '../App'

const FUTURE_ISO = new Date(Date.now() + 86_400_000 * 5).toISOString()
const USER_OBJ = { id: 'u1', name: 'Alice', email: 'alice@example.com', role: 'USER', created_at: FUTURE_ISO }
const ADMIN_OBJ = { id: 'a1', name: 'Admin', email: 'admin@example.com', role: 'ADMIN', created_at: FUTURE_ISO }

function mockJson(status: number, body: unknown) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
}

describe('Slice 13: Tixie Grounded Concierge', () => {
  afterEach(() => vi.restoreAllMocks())

  it('opens Tixie for USER, sends active lang, and confirms book_tickets action card', async () => {
    localStorage.setItem('token', 'jwt-user')
    localStorage.setItem('lang', 'es')
    const fetchMock = vi.fn((url: string, init?: RequestInit) => {
      if (url.includes('/api/auth/me')) return Promise.resolve(mockJson(200, USER_OBJ))
      if (url.includes('/api/events') && !url.includes('/book')) return Promise.resolve(mockJson(200, []))
      if (url.includes('/api/assistant/chat')) {
        expect(JSON.parse(String(init?.body))).toMatchObject({ message: 'book 2 tickets for CONF-2026', lang: 'es' })
        return Promise.resolve(mockJson(200, {
          message: 'Ready to book 2 ticket(s) for Global Summit (CONF-2026).',
          detected_lang: 'es',
          suggestions: ['Show upcoming events'],
          sources: ['CONF-2026'],
          action: {
            type: 'book_tickets',
            label: 'Confirm Booking',
            payload: {
              event_id: 'e1', event_code: 'CONF-2026', event_name: 'Global Summit',
              tickets: 2, unit_price: '50.00', total_price: '100.00',
            },
          },
        }))
      }
      if (url.includes('/api/events/e1/book')) {
        return Promise.resolve(mockJson(201, {
          id: 'b1', user_id: 'u1', event_id: 'e1', tickets: 2,
          total_price: '100.00', booked_at: FUTURE_ISO, status: 'confirmed',
        }))
      }
      return Promise.resolve(mockJson(200, []))
    })
    vi.stubGlobal('fetch', fetchMock)

    render(<App />)
    await waitFor(() => expect(screen.getByRole('button', { name: /tixie/i })).toBeInTheDocument())
    fireEvent.click(screen.getByRole('button', { name: /tixie/i }))

    expect(screen.getByRole('button', { name: /show upcoming events/i })).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText(/ask tixie/i), { target: { value: 'book 2 tickets for CONF-2026' } })
    fireEvent.click(screen.getByRole('button', { name: /send/i }))

    await waitFor(() => expect(screen.getByText(/ready to book 2 ticket/i)).toBeInTheDocument())
    expect(screen.getAllByText('CONF-2026').length).toBeGreaterThanOrEqual(1)

    fireEvent.click(screen.getByRole('button', { name: /confirm booking/i }))
    await waitFor(() => expect(screen.getByText(/booking confirmed/i)).toBeInTheDocument())
    expect(fetchMock.mock.calls.some(([u]) => String(u).includes('/api/events/e1/book'))).toBe(true)
  })

  it('opens pre-filled EventFormModal when ADMIN clicks Open Event Form on prefill_event card', async () => {
    localStorage.setItem('token', 'jwt-admin')
    vi.stubGlobal('fetch', vi.fn((url: string) => {
      if (url.includes('/api/auth/me')) return Promise.resolve(mockJson(200, ADMIN_OBJ))
      if (url.includes('/api/assistant/chat')) {
        return Promise.resolve(mockJson(200, {
          message: 'Prepared a draft for Jazz Night (CONC-2026-JAZZ) at Pune.',
          detected_lang: 'en',
          suggestions: ['Event analytics report'],
          sources: ['Admin Draft'],
          action: {
            type: 'prefill_event',
            label: 'Open Event Form',
            payload: {
              event_code: 'CONC-2026-JAZZ', name: 'Jazz Night', venue: 'Pune',
              category: 'concert', ticket_price: '50.00', seats_available: 100,
            },
          },
        }))
      }
      return Promise.resolve(mockJson(200, []))
    }))

    render(<App />)
    await waitFor(() => expect(screen.getByRole('button', { name: /tixie/i })).toBeInTheDocument())
    fireEvent.click(screen.getByRole('button', { name: /tixie/i }))

    expect(screen.getByRole('button', { name: /event analytics report/i })).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText(/ask tixie/i), { target: { value: 'create concert Jazz Night at Pune' } })
    fireEvent.click(screen.getByRole('button', { name: /send/i }))

    await waitFor(() => expect(screen.getByRole('button', { name: /open event form/i })).toBeInTheDocument())
    fireEvent.click(screen.getByRole('button', { name: /open event form/i }))

    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByDisplayValue('CONC-2026-JAZZ')).toBeInTheDocument()
    expect(within(dialog).getByDisplayValue('Jazz Night')).toBeInTheDocument()
    expect(within(dialog).getByDisplayValue('Pune')).toBeInTheDocument()
  })
})
