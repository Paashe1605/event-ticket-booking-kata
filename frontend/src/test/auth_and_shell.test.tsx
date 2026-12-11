import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import App from '../App'

function mockJsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

afterEach(() => {
  cleanup()
  localStorage.clear()
  document.documentElement.classList.remove('dark')
  vi.unstubAllGlobals()
})

describe('Auth & Shell Foundation', () => {
  it('renders Sign In by default, switches to Create Account, and validates short password inline', () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    render(<App />)

    expect(screen.getByRole('heading', { name: /sign in/i })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('tab', { name: /create account/i }))

    fireEvent.change(screen.getByLabelText(/full name/i), { target: { value: 'Alice' } })
    fireEvent.change(screen.getByLabelText(/email/i), { target: { value: 'alice@example.com' } })
    fireEvent.change(screen.getByLabelText(/^password$/i), { target: { value: 'short' } })
    fireEvent.click(screen.getByRole('button', { name: /create account/i }))

    expect(screen.getByText(/at least 8 characters/i)).toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('logs in, persists token, shows user shell + role badge, and logs out', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        mockJsonResponse(200, {
          access_token: 'jwt-abc',
          token_type: 'bearer',
          user: { id: 'u1', name: 'Alice', email: 'alice@example.com', role: 'ADMIN', created_at: '2026-12-11T00:00:00Z' },
        }),
      )
      .mockResolvedValueOnce(mockJsonResponse(200, []))
      .mockResolvedValueOnce(mockJsonResponse(200, {
        total_events: 0, upcoming_events: 0, total_bookings: 0, confirmed_tickets_sold: 0,
        gross_revenue: '0.00', total_seats_remaining: 0, occupancy_rate: 0, top_event_tickets: 0,
      }))
    vi.stubGlobal('fetch', fetchMock)
    render(<App />)

    fireEvent.change(screen.getByLabelText(/email/i), { target: { value: 'alice@example.com' } })
    fireEvent.change(screen.getByLabelText(/^password$/i), { target: { value: 'strongpass' } })
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }))

    await waitFor(() => expect(screen.getByText('Alice')).toBeInTheDocument())
    expect(screen.getByText('ADMIN')).toBeInTheDocument()
    expect(localStorage.getItem('token')).toBe('jwt-abc')

    fireEvent.click(screen.getByRole('button', { name: /logout/i }))
    expect(localStorage.getItem('token')).toBeNull()
    expect(screen.getByRole('heading', { name: /sign in/i })).toBeInTheDocument()
  })

  it('shows inline API error messages on 401 login and 409 register', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(mockJsonResponse(401, { detail: 'Invalid email or password' }))
      .mockResolvedValueOnce(mockJsonResponse(409, { detail: 'Email is already registered' }))
    vi.stubGlobal('fetch', fetchMock)
    render(<App />)

    fireEvent.change(screen.getByLabelText(/email/i), { target: { value: 'alice@example.com' } })
    fireEvent.change(screen.getByLabelText(/^password$/i), { target: { value: 'wrongpass' } })
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }))
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Invalid email or password'))

    fireEvent.click(screen.getByRole('tab', { name: /create account/i }))
    fireEvent.change(screen.getByLabelText(/full name/i), { target: { value: 'Alice' } })
    fireEvent.change(screen.getByLabelText(/email/i), { target: { value: 'alice@example.com' } })
    fireEvent.change(screen.getByLabelText(/^password$/i), { target: { value: 'strongpass' } })
    fireEvent.click(screen.getByRole('button', { name: /create account/i }))
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Email is already registered'))
  })

  it('toggles dark class on documentElement and switches languages en/hi/gu/es', () => {
    vi.stubGlobal('fetch', vi.fn())
    render(<App />)

    fireEvent.click(screen.getByRole('button', { name: /toggle theme/i }))
    expect(document.documentElement.classList.contains('dark')).toBe(true)
    expect(localStorage.getItem('theme')).toBe('dark')

    fireEvent.click(screen.getByRole('button', { name: /language/i }))
    fireEvent.click(screen.getByRole('option', { name: /हिन्दी/i }))
    expect(screen.getByRole('heading', { name: /साइन इन/i })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /language/i }))
    fireEvent.click(screen.getByRole('option', { name: /ગુજરાતી/i }))
    expect(screen.getByRole('heading', { name: /સાઇન ઇન/i })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /language/i }))
    fireEvent.click(screen.getByRole('option', { name: /español/i }))
    expect(screen.getByRole('heading', { name: /iniciar sesión/i })).toBeInTheDocument()
    expect(localStorage.getItem('lang')).toBe('es')
  })
})
