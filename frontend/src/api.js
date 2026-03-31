import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  // withCredentials removed: causes Django CSRF 403 errors on POST requests
  // since this app uses no session auth, cookies are not needed
});

export const createTicket = (name, user_photo) => api.post('/tickets/', { name, user_photo });
export const batchTickets = (count, contactDetails = {}) => api.post('/batch-tickets/', { 
  count,
  name: contactDetails.name,
  phone_number: contactDetails.phone_number,
  email: contactDetails.email,
  face_data: contactDetails.face_data
});
export const callNextTicket = (counterId) => api.post(`/counters/${counterId}/call/`);
export const completeTicket = (ticketId) => api.post(`/tickets/${ticketId}/complete/`);
export const getActiveSystem = () => api.get('/system/active/');
export const getDashboardAnalytics = () => api.get('/dashboard/');
export const logCrowdData = (face_count) => api.post('/crowd/', { face_count });

export default api;