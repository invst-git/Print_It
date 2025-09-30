import axios from 'axios';

// Create a centralized axios instance
const api = axios.create({
  baseURL: '/api',
});

// --- DEFINITIVE FIX: Restore and export the setAuthToken function ---
// This function allows other parts of the app to set the auth token dynamically.
export const setAuthToken = (token) => {
  if (token) {
    api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  } else {
    delete api.defaults.headers.common['Authorization'];
  }
};

// Global error interceptor for handling 401 Unauthorized responses
export const setupErrorInterceptor = (logoutUser) => {
  api.interceptors.response.use(
    (response) => response,
    (error) => {
      if (error.response && error.response.status === 401) {
        // This will be triggered for expired sessions or invalid tokens
        logoutUser();
      }
      return Promise.reject(error);
    }
  );
};

export default api;
