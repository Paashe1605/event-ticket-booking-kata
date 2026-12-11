import type { BookingItem, EventItem, EventPayload, EventSearchParams } from '../types'
import { apiRequest } from './client'

function buildSearchQuery(filters: EventSearchParams): string {
  const params = new URLSearchParams()
  const textFields: [keyof EventSearchParams, string | undefined][] = [
    ['name', filters.name?.trim()],
    ['venue', filters.venue?.trim()],
    ['category', filters.category?.trim()],
    ['min_price', filters.min_price?.trim()],
    ['max_price', filters.max_price?.trim()],
  ]
  for (const [key, val] of textFields) {
    if (val) params.set(key, val)
  }
  if (filters.date_from) params.set('date_from', new Date(filters.date_from).toISOString())
  if (filters.date_to) params.set('date_to', new Date(filters.date_to).toISOString())
  const qs = params.toString()
  return qs ? `?${qs}` : ''
}

export const eventsApi = {
  listUpcoming: (token: string, limit = 50, offset = 0) =>
    apiRequest<EventItem[]>(`/api/events?limit=${limit}&offset=${offset}`, {}, token),
  listAll: (token: string) =>
    apiRequest<EventItem[]>('/api/events/search', {}, token),
  search: (token: string, filters: EventSearchParams) =>
    apiRequest<EventItem[]>(`/api/events/search${buildSearchQuery(filters)}`, {}, token),
  bookTickets: (token: string, eventId: string, tickets: number) =>
    apiRequest<BookingItem>(
      `/api/events/${eventId}/book`,
      { method: 'POST', body: JSON.stringify({ tickets }) },
      token,
    ),
  create: (token: string, payload: EventPayload) =>
    apiRequest<EventItem>(
      '/api/events',
      { method: 'POST', body: JSON.stringify(payload) },
      token,
    ),
  update: (token: string, eventId: string, payload: EventPayload) =>
    apiRequest<EventItem>(
      `/api/events/${eventId}`,
      { method: 'PUT', body: JSON.stringify(payload) },
      token,
    ),
  remove: (token: string, eventId: string) =>
    apiRequest<void>(`/api/events/${eventId}`, { method: 'DELETE' }, token),
  addSeats: (token: string, eventId: string, seats: number) =>
    apiRequest<EventItem>(
      `/api/events/${eventId}/add-seats`,
      { method: 'POST', body: JSON.stringify({ seats }) },
      token,
    ),
}
