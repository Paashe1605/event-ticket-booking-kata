import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import App from '../App'

const FUTURE_ISO = new Date(Date.now() + 86_400_000 * 5).toISOString()
const USER_OBJ = { id: 'u1', name: 'Alice', email: 'alice@example.com', role: 'USER', created_at: FUTURE_ISO }

function mockJson(status: number, body: unknown) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
}

describe('Slice 14: Responsive Navbar, AmbientBackdrop & Security Links', () => {
  afterEach(() => vi.restoreAllMocks())

  it('renders mobile menu toggle with aria-expanded and reveals mobile drawer controls', async () => {
    localStorage.setItem('token', 'jwt-user')
    vi.stubGlobal('fetch', vi.fn((url: string) => {
      if (url.includes('/api/auth/me')) return Promise.resolve(mockJson(200, USER_OBJ))
      return Promise.resolve(mockJson(200, []))
    }))

    render(<App />)
    await waitFor(() => expect(screen.getByText('USER')).toBeInTheDocument())

    const toggle = screen.getByRole('button', { name: /toggle navigation menu/i })
    expect(toggle).toHaveAttribute('aria-expanded', 'false')

    fireEvent.click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    const drawer = screen.getByTestId('mobile-nav-drawer')
    expect(within(drawer).getByLabelText('Currency')).toBeInTheDocument()
    expect(within(drawer).getByRole('button', { name: /language/i })).toBeInTheDocument()
    expect(within(drawer).getByRole('button', { name: /logout/i })).toBeInTheDocument()
  })

  it('renders AmbientBackdrop non-interactively with aria-hidden and pointer-events-none', () => {
    vi.stubGlobal('fetch', vi.fn())
    render(<App />)
    const backdrop = screen.getByTestId('ambient-backdrop')
    expect(backdrop).toHaveAttribute('aria-hidden', 'true')
    expect(backdrop.className).toContain('pointer-events-none')
  })

  it('renders mobile hero tagline in AuthPanel and secures external Maps links', async () => {
    localStorage.setItem('token', 'jwt-user')
    vi.stubGlobal('fetch', vi.fn((url: string) => {
      if (url.includes('/api/auth/me')) return Promise.resolve(mockJson(200, USER_OBJ))
      return Promise.resolve(mockJson(200, [{
        id: 'e1', event_code: 'CONF-SEC', name: 'Sec Summit', venue: 'Main Hall',
        category: 'conference', event_datetime: FUTURE_ISO, ticket_price: '40.00', seats_available: 12,
      }]))
    }))

    const { unmount } = render(<App />)
    await waitFor(() => expect(screen.getByRole('link', { name: /maps/i })).toBeInTheDocument())
    expect(screen.getByRole('link', { name: /maps/i })).toHaveAttribute('rel', 'noopener noreferrer')
    unmount()

    localStorage.clear()
    vi.stubGlobal('fetch', vi.fn())
    render(<App />)
    const mobileStrip = screen.getByTestId('mobile-hero-strip')
    expect(mobileStrip).toBeInTheDocument()
    expect(mobileStrip.className).toContain('lg:hidden')
  })
})
