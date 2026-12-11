import type { AdminAnalytics } from '../types'
import { ApiClientError, apiRequest } from './client'

const BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000'

export const adminApi = {
  getAnalytics: (token: string) =>
    apiRequest<AdminAnalytics>('/api/admin/analytics', {}, token),

  downloadAttendeesCsv: async (
    token: string,
    eventId: string,
    eventCode: string,
  ): Promise<void> => {
    const res = await fetch(`${BASE_URL}/api/admin/events/${eventId}/attendees.csv`, {
      headers: { Authorization: `Bearer ${token}` },
    })
    if (!res.ok) {
      throw new ApiClientError(res.status, `Export failed (${res.status})`)
    }
    const blob = await res.blob()
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `attendees-${eventCode}.csv`
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
  },
}
