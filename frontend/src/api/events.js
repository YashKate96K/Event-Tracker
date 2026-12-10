import apiClient from './client';

export async function fetchEvents(includePast = false) {
  const { data } = await apiClient.get('/api/events', {
    params: includePast ? { include_past: true } : undefined,
  });
  return data;
}

export async function searchEvents(filters) {
  const params = Object.fromEntries(
    Object.entries(filters).filter(([, v]) => v !== '' && v !== null && v !== undefined)
  );
  const { data } = await apiClient.get('/api/events/search', { params });
  return data;
}

export async function fetchEventById(id) {
  const { data } = await apiClient.get(`/api/events/${id}`);
  return data;
}

export async function createEvent(payload) {
  const { data } = await apiClient.post('/api/events', payload);
  return data;
}

export async function updateEvent(id, payload) {
  const { data } = await apiClient.put(`/api/events/${id}`, payload);
  return data;
}

export async function deleteEvent(id) {
  await apiClient.delete(`/api/events/${id}`);
}

export async function addEventSeats(id, seats) {
  const { data } = await apiClient.post(`/api/events/${id}/add-seats`, { seats });
  return data;
}

export async function bookEventTickets(id, quantity) {
  const { data } = await apiClient.post(`/api/events/${id}/book`, { quantity });
  return data;
}
