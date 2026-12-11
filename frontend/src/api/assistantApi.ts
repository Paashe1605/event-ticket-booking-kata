import type { AssistantReply } from '../types'
import { apiRequest } from './client'

export const assistantApi = {
  chat(token: string, message: string, lang: string): Promise<AssistantReply> {
    return apiRequest<AssistantReply>(
      '/api/assistant/chat',
      { method: 'POST', body: JSON.stringify({ message, lang }) },
      token,
    )
  },
}
