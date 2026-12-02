import api from './api';

export type ChatTurn = { role: 'user' | 'assistant'; content: string };
export type ChatTour = {
  id: string; name: string; destination: string; duration?: string; pricePerPerson: number; image?: string;
  rating?: number; reviewCount?: number; nextDeparture?: { startDate: string; endDate: string; availableSeats: number } | null;
  actions?: Array<'view' | 'book' | 'compare'>;
};
export type ChatResponse = {
  reply: string; mode: 'gemini' | 'catalog'; notice: string; suggestions: string[]; tours: ChatTour[];
};

export const getChatStatus = async () => {
  const { data } = await api.get<{ mode: 'gemini' | 'catalog'; suggestions: string[] }>('/chat/status');
  return data;
};

export const sendChatMessage = async (message: string, history: ChatTurn[], signal?: AbortSignal) => {
  try {
    const { data } = await api.post<ChatResponse>('/chat/messages/me', { message }, { timeout: 65000, signal });
    return data;
  } catch (error: any) {
    if (error.response?.status !== 401) throw error;
    const { data } = await api.post<ChatResponse>('/chat/messages', { message, history }, { timeout: 65000, signal });
    return data;
  }
};

export const getChatHistory = async (): Promise<ChatTurn[]> => {
  try {
    const { data } = await api.get<{ messages: ChatTurn[] }>('/chat/history');
    return data.messages || [];
  } catch (error: any) {
    if (error.response?.status === 401 || error.response?.status === 404) return [];
    throw error;
  }
};

export const clearChatHistory = async (): Promise<void> => {
  try { await api.delete('/chat/history'); }
  catch (error: any) { if (error.response?.status !== 401 && error.response?.status !== 404) throw error; }
};
