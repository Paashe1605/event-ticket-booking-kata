export type UserRole = 'USER' | 'ADMIN'

export interface User {
  id: string
  name: string
  email: string
  role: UserRole
  created_at: string
}

export interface AuthResponse {
  access_token: string
  token_type: string
  user: User
}

export interface EventItem {
  id: string
  event_code: string
  name: string
  venue: string
  category: string
  event_datetime: string
  ticket_price: string
  seats_available: number
}

export interface BookingItem {
  id: string
  user_id: string
  event_id: string
  tickets: number
  total_price: string
  booked_at: string
  status: 'confirmed' | 'cancelled'
  event_code?: string
  event_name?: string
  event_venue?: string
  event_category?: string
  event_datetime?: string
}

export interface EventSearchParams {
  name?: string
  venue?: string
  category?: string
  date_from?: string
  date_to?: string
  min_price?: string
  max_price?: string
}

export interface BookingWithEventItem extends BookingItem {
  event_code: string
  event_name: string
  event_venue: string
  event_category: string
  event_datetime: string
}

export interface EventPayload {
  event_code: string
  name: string
  venue: string
  category: string
  event_datetime: string
  ticket_price: number
  seats_available: number
}
