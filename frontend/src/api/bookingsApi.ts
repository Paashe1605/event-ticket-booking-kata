import type { BookingItem, BookingWithEventItem } from '../types'
import { apiRequest } from './client'

export const bookingsApi = {
  listMine: (token: string) =>
    apiRequest<BookingWithEventItem[]>('/api/bookings/me', {}, token),
  cancel: (token: string, bookingId: string) =>
    apiRequest<BookingItem>(
      `/api/bookings/${bookingId}/cancel`,
      { method: 'POST' },
      token,
    ),
}
