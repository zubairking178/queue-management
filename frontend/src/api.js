// import axios from 'axios';

// const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api';

// const api = axios.create({
//   baseURL: API_BASE_URL,
// });

// export const createTicket = (name, user_photo) => api.post('/tickets/', { name, user_photo });
// export const batchTickets = (count, contactDetails = {}) => api.post('/batch-tickets/', { 
//   count,
//   name: contactDetails.name,
//   phone_number: contactDetails.phone_number,
//   email: contactDetails.email,
//   face_data: contactDetails.face_data
// });
// export const callNextTicket = (counterId) => api.post(`/counters/${counterId}/call/`);
// export const completeTicket = (ticketId) => api.post(`/tickets/${ticketId}/complete/`);
// export const getActiveSystem = () => api.get('/system/active/');
// export const getDashboardAnalytics = () => api.get('/dashboard/');
// export const logCrowdData = (face_count) => api.post('/crowd/', { face_count });

// export default api;
import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true, // ← sends session cookies automatically
});

// Auto-attach token if you're using token-based auth (Django REST Knox/JWT)
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token') || sessionStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Token ${token}`; // use `Bearer ${token}` if JWT
  }
  return config;
});

// Auto-redirect to login if 401/403 received
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 || error.response?.status === 403) {
      window.location.href = '/login'; // adjust to your login route
    }
    return Promise.reject(error);
  }
);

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