import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import App from '../App'
import type { EventItem } from '../types'

function mockJsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

const FUTURE_ISO = new Date(Date.now() + 7 * 86400 * 1000).toISOString()
const PAST_ISO = new Date(Date.now() - 3600 * 1000).toISOString()

const SAMPLE_EVENTS: EventItem[] = [
  {
    id: 'evt-1',
    event_code: 'CONF-2026',
    name: 'React Architecture Summit',
    venue: 'Grand Hall',
    category: 'conference',
    event_datetime: FUTURE_ISO,
    ticket_price: '49.90',
    seats_available: 25,
  },
  {
    id: 'evt-2',
    event_code: 'ROCK-99',
    name: 'Sold Out Rock Night',
    venue: 'Arena',
    category: 'concert',
    event_datetime: FUTURE_ISO,
    ticket_price: '75.00',
    seats_available: 0,
  },
  {
    id: 'evt-3',
    event_code: 'PAST-01',
    name: 'Already Started Gala',
    venue: 'Theater',
    category: 'theatre',
    event_datetime: PAST_ISO,
    ticket_price: '30.00',
    seats_available: 12,
  },
]

const TEST_USER = {
  id: 'u-1',
  name: 'Alice',
  email: 'alice@example.com',
  role: 'USER',
  created_at: '2026-12-11T00:00:00Z',
}

beforeEach(() => {
  localStorage.setItem('token', 'jwt-user')
})

afterEach(() => {
  cleanup()
  localStorage.clear()
  vi.unstubAllGlobals()
})

describe('Events Dashboard & Booking Flow', () => {
  it('loads upcoming events, disables Book for sold-out and started events, and searches/resets', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(mockJsonResponse(200, TEST_USER))
      .mockResolvedValueOnce(mockJsonResponse(200, SAMPLE_EVENTS))
      .mockResolvedValueOnce(mockJsonResponse(200, [SAMPLE_EVENTS[0]]))
      .mockResolvedValueOnce(mockJsonResponse(200, SAMPLE_EVENTS))
    vi.stubGlobal('fetch', fetchMock)

    render(<App />)

    await waitFor(() => expect(screen.getByText('React Architecture Summit')).toBeInTheDocument())
    expect(screen.getByText('CONF-2026')).toBeInTheDocument()
    expect(screen.getByText('Grand Hall')).toBeInTheDocument()
    expect(screen.getByText('$49.90')).toBeInTheDocument()
    expect(screen.getByText(/25 seats left/i)).toBeInTheDocument()

    const disabledSoldOut = screen.getByRole('button', { name: /sold out/i })
    const disabledStarted = screen.getByRole('button', { name: /event started/i })
    expect(disabledSoldOut).toBeDisabled()
    expect(disabledStarted).toBeDisabled()

    fireEvent.change(screen.getByLabelText(/event name/i), { target: { value: 'Summit' } })
    fireEvent.change(screen.getByLabelText(/category/i), { target: { value: 'conference' } })
    fireEvent.click(screen.getByRole('button', { name: /^search$/i }))

    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining('/api/events/search?name=Summit&category=conference'),
        expect.anything(),
      ),
    )

    fireEvent.click(screen.getByRole('button', { name: /reset/i }))
    await waitFor(() =>
      expect(fetchMock).toHaveBeenLastCalledWith(
        expect.stringContaining('/api/events?limit=50&offset=0'),
        expect.anything(),
      ),
    )
  })

  it('opens booking modal, updates live total, books 2 tickets, and decrements card seats', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(mockJsonResponse(200, TEST_USER))
      .mockResolvedValueOnce(mockJsonResponse(200, [SAMPLE_EVENTS[0]]))
      .mockResolvedValueOnce(
        mockJsonResponse(201, {
          id: 'bkg-1',
          user_id: 'u-1',
          event_id: 'evt-1',
          tickets: 2,
          total_price: '99.80',
          booked_at: FUTURE_ISO,
          status: 'confirmed',
        }),
      )
    vi.stubGlobal('fetch', fetchMock)

    render(<App />)
    await waitFor(() => expect(screen.getByText('React Architecture Summit')).toBeInTheDocument())

    fireEvent.click(screen.getByRole('button', { name: /^book$/i }))
    const dialog = screen.getByRole('dialog')
    expect(dialog).toBeInTheDocument()
    expect(within(dialog).getAllByText('$49.90').length).toBeGreaterThanOrEqual(1)

    fireEvent.click(within(dialog).getByRole('button', { name: /increase quantity/i }))
    expect(within(dialog).getByText('$99.80')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /confirm booking/i }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(fetchMock).toHaveBeenLastCalledWith(
      expect.stringContaining('/api/events/evt-1/book'),
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ tickets: 2 }),
      }),
    )
    expect(screen.getByText(/23 seats left/i)).toBeInTheDocument()
    expect(screen.getByText(/booking confirmed/i)).toBeInTheDocument()
  })

  it('shows inline error in modal on 409 conflict without closing or mutating seats', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(mockJsonResponse(200, TEST_USER))
      .mockResolvedValueOnce(mockJsonResponse(200, [SAMPLE_EVENTS[0]]))
      .mockResolvedValueOnce(mockJsonResponse(409, { detail: 'Not enough seats available' }))
    vi.stubGlobal('fetch', fetchMock)

    render(<App />)
    await waitFor(() => expect(screen.getByText('React Architecture Summit')).toBeInTheDocument())

    fireEvent.click(screen.getByRole('button', { name: /^book$/i }))
    fireEvent.click(screen.getByRole('button', { name: /confirm booking/i }))

    await waitFor(() =>
      expect(screen.getByRole('alert')).toHaveTextContent('Not enough seats available'),
    )
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(screen.getByText(/25 seats left/i)).toBeInTheDocument()
  })
})
