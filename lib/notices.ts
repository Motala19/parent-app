import { api } from './api';

export async function setDone(id: number, done: boolean) {
  await api(`/announcements/${id}/done`, { method: done ? 'POST' : 'DELETE' });
}

// Clearing hides things for this parent only. The school keeps the records.
export const clearNotice = (id: number) => api(`/announcements/${id}`, { method: 'DELETE' });
export const clearAllNotices = (type = '') => api('/announcements/clear', { method: 'POST', body: { type } });
export const clearNotification = (id: string) => api(`/notifications/${id}`, { method: 'DELETE' });
export const clearAllNotifications = () => api('/notifications', { method: 'DELETE' });
export const hideMessage = (id: number) => api(`/messages/${id}`, { method: 'DELETE' });
export const hideConversation = (id: number) => api(`/conversations/${id}`, { method: 'DELETE' });