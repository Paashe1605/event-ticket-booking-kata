import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import App from '../App'
import { EventMediaBanner } from '../components/EventMediaBanner'
import type { AdminAnalytics, BookingPass, BookingWithEventItem, EventItem } from '../types'

function mockJson(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

const FUTURE_ISO = new Date(Date.now() + 7 * 86400 * 1000).toISOString()
const USER_OBJ = { id: 'u1', name: 'Alice', email: 'alice@example.com', role: 'USER', created_at: FUTURE_ISO }
const ADMIN_OBJ = { id: 'a1', name: 'Root', email: 'admin@eventpass.com', role: 'ADMIN', created_at: FUTURE_ISO }

const SAMPLE_EVENT: EventItem = {
  id: 'e1', event_code: 'CONF-2026-AB12', name: 'Summit', venue: 'Grand Hall',
  category: 'conference', event_datetime: FUTURE_ISO, ticket_price: '50.00', seats_available: 40,
  banner_url: 'https://cdn.example.com/banner.jpg', logo_url: null,
}

const SAMPLE_BOOKING: BookingWithEventItem = {
  id: '12345678-abcd', user_id: 'u1', event_id: 'e1', tickets: 2, total_price: '100.00',
  booked_at: FUTURE_ISO, status: 'confirmed', event_code: 'CONF-2026-AB12',
  event_name: 'Summit', event_venue: 'Grand Hall', event_category: 'conference',
  event_datetime: FUTURE_ISO, banner_url: null, logo_url: null,
}

const SAMPLE_PASS: BookingPass = {
  booking_id: '12345678-abcd', pass_token: 'signed.jwt.pass', pass_code: 'PASS-12345678',
  tickets: 2, total_price: '100.00', booked_at: FUTURE_ISO, status: 'confirmed',
  attendee_name: 'Alice', attendee_email: 'alice@example.com', event_id: 'e1',
  event_code: 'CONF-2026-AB12', event_name: 'Summit', event_venue: 'Grand Hall',
  event_category: 'conference', event_datetime: FUTURE_ISO,
  maps_url: 'https://www.google.com/maps/search/?api=1&query=Grand+Hall',
  banner_url: null, logo_url: null,
}

const SAMPLE_ANALYTICS: AdminAnalytics = {
  total_events: 4, upcoming_events: 3, total_bookings: 12, confirmed_tickets_sold: 25,
  gross_revenue: '1250.00', total_seats_remaining: 75, occupancy_rate: 25.0,
  top_event_name: 'Summit', top_event_tickets: 15,
}

afterEach(() => {
  cleanup()
  localStorage.clear()
  vi.unstubAllGlobals()
})

describe('Slice 11: Media, QR Pass, Code Generator & Admin Intelligence', () => {
  it('renders graceful SVG fallback when banner_url is missing or fails to load', () => {
    const { rerender } = render(
      <EventMediaBanner category="conference" eventName="Summit" bannerUrl={null} logoUrl={null} />,
    )
    expect(screen.getByTestId('event-banner-fallback')).toBeInTheDocument()

    rerender(
      <EventMediaBanner
        category="conference"
        eventName="Summit"
        bannerUrl="https://bad.example.com/404.png"
        logoUrl="https://bad.example.com/logo.png"
      />,
    )
    const img = screen.getByAltText('Summit banner')
    fireEvent.error(img)
    expect(screen.getByTestId('event-banner-fallback')).toBeInTheDocument()
  })

  it('generates uppercase event code in EventFormModal', async () => {
    localStorage.setItem('token', 'jwt-admin')
    vi.stubGlobal('fetch', vi.fn((url: string) => {
      if (url.includes('/api/auth/me')) return Promise.resolve(mockJson(200, ADMIN_OBJ))
      if (url.includes('/api/admin/analytics')) return Promise.resolve(mockJson(200, SAMPLE_ANALYTICS))
      return Promise.resolve(mockJson(200, []))
    }))

    render(<App />)
    await waitFor(() => expect(screen.getByRole('button', { name: /add event/i })).toBeInTheDocument())
    fireEvent.click(screen.getByRole('button', { name: /add event/i }))

    const dialog = screen.getByRole('dialog')
    fireEvent.click(within(dialog).getByRole('button', { name: /generate/i }))
    const codeInput = within(dialog).getByLabelText(/event code/i) as HTMLInputElement
    expect(codeInput.value).toMatch(/^CONF-\d{4}-[A-Z0-9]{4}$/)
  })

  it('opens TicketPassModal from My Bookings with QR code, pass code, and Maps link', async () => {
    localStorage.setItem('token', 'jwt-user')
    vi.stubGlobal('fetch', vi.fn((url: string) => {
      if (url.includes('/api/auth/me')) return Promise.resolve(mockJson(200, USER_OBJ))
      if (url.includes('/api/bookings/me')) return Promise.resolve(mockJson(200, [SAMPLE_BOOKING]))
      if (url.includes('/pass')) return Promise.resolve(mockJson(200, SAMPLE_PASS))
      return Promise.resolve(mockJson(200, []))
    }))

    render(<App />)
    await waitFor(() => expect(screen.getByRole('tab', { name: /my bookings/i })).toBeInTheDocument())
    fireEvent.click(screen.getByRole('tab', { name: /my bookings/i }))
    await waitFor(() => expect(screen.getByRole('button', { name: /view pass/i })).toBeInTheDocument())

    fireEvent.click(screen.getByRole('button', { name: /view pass/i }))
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByText('PASS-12345678')).toBeInTheDocument()
    expect(within(dialog).getByRole('link', { name: /open in google maps/i })).toHaveAttribute(
      'href',
      SAMPLE_PASS.maps_url,
    )
    expect(dialog.querySelector('svg')).toBeInTheDocument()
  })

  it('renders Admin analytics KPIs, verifies pass token, and triggers CSV download', async () => {
    localStorage.setItem('token', 'jwt-admin')
    const createUrlMock = vi.fn(() => 'blob:mock')
    const revokeUrlMock = vi.fn()
    vi.stubGlobal('URL', { ...URL, createObjectURL: createUrlMock, revokeObjectURL: revokeUrlMock })

    const fetchMock = vi.fn((url: string) => {
      if (url.includes('/api/auth/me')) return Promise.resolve(mockJson(200, ADMIN_OBJ))
      if (url.includes('/api/admin/analytics')) return Promise.resolve(mockJson(200, SAMPLE_ANALYTICS))
      if (url.includes('/api/events/search')) return Promise.resolve(mockJson(200, [SAMPLE_EVENT]))
      if (url.includes('/api/bookings/verify-pass')) {
        return Promise.resolve(mockJson(200, {
          valid: true, reason: 'Valid confirmed pass', booking_id: '12345678-abcd',
          status: 'confirmed', attendee_name: 'Alice', event_code: 'CONF-2026-AB12',
          event_name: 'Summit', tickets: 2,
        }))
      }
      if (url.includes('/attendees.csv')) {
        return Promise.resolve(new Response('booking_id,attendee_name\n1,Alice', {
          status: 200, headers: { 'Content-Type': 'text/csv' },
        }))
      }
      return Promise.resolve(mockJson(200, []))
    })
    vi.stubGlobal('fetch', fetchMock)

    render(<App />)
    await waitFor(() => expect(screen.getByText(/\$1,?250\.00/)).toBeInTheDocument())
    expect(screen.getByText('25.0%')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /verify pass/i }))
    const dialog = screen.getByRole('dialog')
    fireEvent.change(within(dialog).getByLabelText(/pass token/i), { target: { value: 'signed.jwt.pass' } })
    fireEvent.click(within(dialog).getByRole('button', { name: /verify/i }))
    await waitFor(() => expect(within(dialog).getByText(/valid confirmed pass/i)).toBeInTheDocument())
    fireEvent.click(within(dialog).getByRole('button', { name: /close/i }))

    fireEvent.click(screen.getByRole('button', { name: /csv/i }))
    await waitFor(() => expect(createUrlMock).toHaveBeenCalled())
  })
})
