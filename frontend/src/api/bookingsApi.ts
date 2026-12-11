import type {
  BookingItem,
  BookingPass,
  BookingWithEventItem,
  PassVerificationResult,
} from '../types'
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
  getPass: (token: string, bookingId: string) =>
    apiRequest<BookingPass>(`/api/bookings/${bookingId}/pass`, {}, token),
  verifyPass: (token: string, passToken: string) =>
    apiRequest<PassVerificationResult>(
      '/api/bookings/verify-pass',
      { method: 'POST', body: JSON.stringify({ pass_token: passToken }) },
      token,
    ),
}
