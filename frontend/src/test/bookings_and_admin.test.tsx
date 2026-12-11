import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import App from '../App'
import type { BookingWithEventItem, EventItem } from '../types'

function mockJsonResponse(status: number, body: unknown): Response {
  return new Response(body === null ? null : JSON.stringify(body), {
    status,
    headers: body === null ? {} : { 'Content-Type': 'application/json' },
  })
}

const FUTURE_ISO = new Date(Date.now() + 7 * 86400 * 1000).toISOString()
const PAST_ISO = new Date(Date.now() - 3600 * 1000).toISOString()

const USER_ACCOUNT = {
  id: 'u-1', name: 'Alice', email: 'alice@example.com', role: 'USER', created_at: PAST_ISO,
}
const ADMIN_ACCOUNT = {
  id: 'a-1', name: 'Root', email: 'admin@example.com', role: 'ADMIN', created_at: PAST_ISO,
}

const SAMPLE_BOOKINGS: BookingWithEventItem[] = [
  {
    id: 'b-upcoming', user_id: 'u-1', event_id: 'e-1', tickets: 2, total_price: '90.00',
    booked_at: PAST_ISO, status: 'confirmed', event_code: 'UP-01', event_name: 'Future Conf',
    event_venue: 'Hall A', event_category: 'conference', event_datetime: FUTURE_ISO,
  },
  {
    id: 'b-past', user_id: 'u-1', event_id: 'e-2', tickets: 1, total_price: '40.00',
    booked_at: PAST_ISO, status: 'confirmed', event_code: 'PAST-01', event_name: 'Past Show',
    event_venue: 'Hall B', event_category: 'concert', event_datetime: PAST_ISO,
  },
  {
    id: 'b-cancelled', user_id: 'u-1', event_id: 'e-3', tickets: 1, total_price: '30.00',
    booked_at: PAST_ISO, status: 'cancelled', event_code: 'CANC-01', event_name: 'Old Expo',
    event_venue: 'Hall C', event_category: 'sports', event_datetime: FUTURE_ISO,
  },
]

const SAMPLE_EVENT: EventItem = {
  id: 'e-1', event_code: 'CONF-01', name: 'PyConf', venue: 'Grand Arena',
  category: 'conference', event_datetime: FUTURE_ISO, ticket_price: '50.00', seats_available: 100,
}

afterEach(() => {
  cleanup()
  localStorage.clear()
  vi.unstubAllGlobals()
})

describe('My Bookings & Admin Console', () => {
  it('defaults USER to Events, hides Admin, and cancels upcoming booking', async () => {
    localStorage.setItem('token', 'jwt-user')
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(mockJsonResponse(200, USER_ACCOUNT))
      .mockResolvedValueOnce(mockJsonResponse(200, []))
      .mockResolvedValueOnce(mockJsonResponse(200, SAMPLE_BOOKINGS))
      .mockResolvedValueOnce(mockJsonResponse(200, { ...SAMPLE_BOOKINGS[0], status: 'cancelled' }))
    vi.stubGlobal('fetch', fetchMock)

    render(<App />)
    await waitFor(() => expect(screen.getByRole('tab', { name: /my bookings/i })).toBeInTheDocument())
    expect(screen.getByRole('tab', { name: /^events$/i })).toHaveAttribute('aria-selected', 'true')
    expect(screen.queryByRole('tab', { name: /^admin$/i })).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('tab', { name: /my bookings/i }))
    await waitFor(() => expect(screen.getByText('Future Conf')).toBeInTheDocument())
    expect(screen.getByText('Past Show')).toBeInTheDocument()
    expect(screen.getByText('Old Expo')).toBeInTheDocument()

    const cancelButtons = screen.getAllByRole('button', { name: /cancel booking/i })
    expect(cancelButtons).toHaveLength(1)
    fireEvent.click(cancelButtons[0])
    fireEvent.click(screen.getByRole('button', { name: /confirm cancel/i }))

    await waitFor(() =>
      expect(fetchMock).toHaveBeenLastCalledWith(
        expect.stringContaining('/api/bookings/b-upcoming/cancel'),
        expect.objectContaining({ method: 'POST' }),
      ),
    )
    expect(screen.queryByRole('button', { name: /cancel booking/i })).not.toBeInTheDocument()
  })

  it('defaults ADMIN to Admin-first tab order, portals modal to body, and picks calendar date/time', async () => {
    localStorage.setItem('token', 'jwt-admin')
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(mockJsonResponse(200, ADMIN_ACCOUNT))
      .mockResolvedValueOnce(mockJsonResponse(200, []))
      .mockResolvedValueOnce(mockJsonResponse(200, {
        total_events: 0, upcoming_events: 0, total_bookings: 0, confirmed_tickets_sold: 0,
        gross_revenue: '0.00', total_seats_remaining: 0, occupancy_rate: 0, top_event_tickets: 0,
      }))
      .mockResolvedValueOnce(mockJsonResponse(409, { detail: 'Event code already exists' }))
      .mockResolvedValueOnce(mockJsonResponse(201, SAMPLE_EVENT))
    vi.stubGlobal('fetch', fetchMock)

    const { container } = render(<App />)
    await waitFor(() => expect(screen.getByRole('button', { name: /add event/i })).toBeInTheDocument())

    const tabs = screen.getAllByRole('tab')
    expect(tabs.map((el) => el.textContent)).toEqual(['Admin', 'Events', 'My Bookings'])
    expect(tabs[0]).toHaveAttribute('aria-selected', 'true')

    fireEvent.click(screen.getByRole('button', { name: /add event/i }))
    const dialog = screen.getByRole('dialog')
    expect(container.contains(dialog)).toBe(false)
    expect(dialog.parentElement?.parentElement).toBe(document.body)

    fireEvent.change(within(dialog).getByLabelText(/event code/i), { target: { value: 'CONF-01' } })
    fireEvent.change(within(dialog).getByLabelText(/^name$/i), { target: { value: 'PyConf' } })
    fireEvent.change(within(dialog).getByLabelText(/venue/i), { target: { value: 'Grand Arena' } })
    fireEvent.click(within(dialog).getByLabelText(/date & time/i))
    fireEvent.click(within(dialog).getByRole('button', { name: '15' }))
    fireEvent.change(within(dialog).getByLabelText(/hour/i), { target: { value: '19' } })
    fireEvent.change(within(dialog).getByLabelText(/minute/i), { target: { value: '30' } })
    fireEvent.change(within(dialog).getByLabelText(/ticket price/i), { target: { value: '50' } })
    fireEvent.change(within(dialog).getByLabelText(/seats available/i), { target: { value: '100' } })

    fireEvent.click(within(dialog).getByRole('button', { name: /save event/i }))
    await waitFor(() =>
      expect(within(dialog).getByRole('alert')).toHaveTextContent('Event code already exists'),
    )

    fireEvent.click(within(dialog).getByRole('button', { name: /save event/i }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(screen.getByText('PyConf')).toBeInTheDocument()
  })

  it('supports Admin edit, add seats, and delete with 409 conflict handling', async () => {
    localStorage.setItem('token', 'jwt-admin')
    const analyticsPayload = {
      total_events: 1, upcoming_events: 1, total_bookings: 0, confirmed_tickets_sold: 0,
      gross_revenue: '0.00', total_seats_remaining: 100, occupancy_rate: 0, top_event_tickets: 0,
    }
    const queue = [
      mockJsonResponse(200, ADMIN_ACCOUNT),
      mockJsonResponse(200, [SAMPLE_EVENT]),
      mockJsonResponse(200, { ...SAMPLE_EVENT, name: 'PyConf Pro' }),
      mockJsonResponse(200, { ...SAMPLE_EVENT, name: 'PyConf Pro', seats_available: 120 }),
      mockJsonResponse(409, { detail: 'Cannot delete an event with existing bookings' }),
      mockJsonResponse(204, null),
    ]
    const fetchMock = vi.fn((url: string) => {
      if (url.includes('/api/admin/analytics')) return Promise.resolve(mockJsonResponse(200, analyticsPayload))
      return Promise.resolve(queue.shift()!)
    })
    vi.stubGlobal('fetch', fetchMock)

    render(<App />)
    await waitFor(() => expect(screen.getByText('PyConf')).toBeInTheDocument())

    fireEvent.click(screen.getByRole('button', { name: /edit/i }))
    const dialog = screen.getByRole('dialog')
    fireEvent.change(within(dialog).getByLabelText(/^name$/i), { target: { value: 'PyConf Pro' } })
    fireEvent.click(within(dialog).getByRole('button', { name: /save event/i }))
    await waitFor(() => expect(screen.getByText('PyConf Pro')).toBeInTheDocument())

    fireEvent.change(screen.getByLabelText(/seats to add/i), { target: { value: '20' } })
    fireEvent.click(screen.getByRole('button', { name: /add seats/i }))
    await waitFor(() => expect(screen.getByText(/120/)).toBeInTheDocument())

    fireEvent.click(screen.getByRole('button', { name: /^delete$/i }))
    fireEvent.click(screen.getByRole('button', { name: /confirm delete/i }))
    await waitFor(() =>
      expect(screen.getByRole('alert')).toHaveTextContent('Cannot delete an event with existing bookings'),
    )
    expect(screen.getByText('PyConf Pro')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /^delete$/i }))
    fireEvent.click(screen.getByRole('button', { name: /confirm delete/i }))
    await waitFor(() => expect(screen.queryByText('PyConf Pro')).not.toBeInTheDocument())
  })
})
