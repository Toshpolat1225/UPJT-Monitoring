import axios from 'axios';

export const IDLE_TIMEOUT_MS = 15 * 60 * 1000;
export const ACTIVITY_KEY = 'lastActivityAt';

/** Faoliyatsizlikni barcha oynalar boʻyicha kuzatish uchun faqat vaqt saqlanadi. */
export const markSessionActivity = () => {
  localStorage.setItem(ACTIVITY_KEY, String(Date.now()));
};

// Sessiya httpOnly cookie'da: kodda token saqlanmaydi va oʻqilmaydi.
const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  // Javobsiz so'rov cheksiz spinner bo'lib qolmaydi; Wialon hisoboti 45 soniyagacha olishi mumkin.
  timeout: 60_000,
  headers: {
    'Content-Type': 'application/json',
    // CSRF himoyasi: server bu sarlavhasiz oʻzgartiruvchi soʻrovni rad etadi.
    'X-Requested-With': 'XMLHttpRequest',
  },
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && error.config?.url !== '/auth/login') {
      window.dispatchEvent(new CustomEvent('auth:unauthorized'));
    }
    return Promise.reject(error);
  },
);

export default apiClient;
