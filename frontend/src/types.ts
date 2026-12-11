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
  banner_url?: string | null
  logo_url?: string | null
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
  banner_url?: string | null
  logo_url?: string | null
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
  banner_url?: string | null
  logo_url?: string | null
}

export interface BookingPass {
  booking_id: string
  pass_token: string
  pass_code: string
  tickets: number
  total_price: string
  booked_at: string
  status: string
  attendee_name: string
  attendee_email: string
  event_id: string
  event_code: string
  event_name: string
  event_venue: string
  event_category: string
  event_datetime: string
  maps_url: string
  banner_url?: string | null
  logo_url?: string | null
}

export interface PassVerificationResult {
  valid: boolean
  reason: string
  booking_id?: string | null
  status?: string | null
  attendee_name?: string | null
  event_code?: string | null
  event_name?: string | null
  tickets?: number | null
}

export interface AdminAnalytics {
  total_events: number
  upcoming_events: number
  total_bookings: number
  confirmed_tickets_sold: number
  gross_revenue: string
  total_seats_remaining: number
  occupancy_rate: number
  top_event_name?: string | null
  top_event_tickets: number
}

export type AssistantActionType = 'book_tickets' | 'prefill_event' | 'navigate'

export interface AssistantAction {
  type: AssistantActionType
  label: string
  payload: Record<string, unknown>
}

export interface AssistantReply {
  message: string
  detected_lang: string
  suggestions: string[]
  sources: string[]
  action?: AssistantAction | null
}
