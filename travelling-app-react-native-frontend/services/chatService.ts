import api from './api';

export type ChatTurn = { role: 'user' | 'assistant'; content: string };
export type ChatTour = {
  id: string; name: string; destination: string; duration?: string; pricePerPerson: number; image?: string;
};
export type ChatResponse = {
  reply: string; mode: 'gemini' | 'catalog'; notice: string; suggestions: string[]; tours: ChatTour[];
};

export const getChatStatus = async () => {
  const { data } = await api.get<{ mode: 'gemini' | 'catalog'; suggestions: string[] }>('/chat/status');
  return data;
};

export const sendChatMessage = async (message: string, history: ChatTurn[], signal?: AbortSignal) => {
  const { data } = await api.post<ChatResponse>('/chat/messages', { message, history }, { timeout: 65000, signal });
  return data;
};
