import axios from 'axios';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8085';

let csrfToken = '';

export const setCsrfToken = (token) => {
  if (token) csrfToken = token;
};

export const getAssetUrl = (path) => {
  if (!path) {
    return 'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?w=800&q=80';
  }
  if (path.startsWith('http://') || path.startsWith('https://')) {
    return path;
  }
  return `${API_BASE_URL}${path.startsWith('/') ? '' : '/'}${path}`;
};

const api = axios.create({
  baseURL: `${API_BASE_URL}/api`,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  if (csrfToken && ['post', 'put', 'delete', 'patch'].includes((config.method || '').toLowerCase())) {
    config.headers['X-CSRF-Token'] = csrfToken;
  }
  return config;
});

api.interceptors.response.use(
  (response) => {
    if (response.data?.csrf_token) {
      setCsrfToken(response.data.csrf_token);
    }
    return response;
  },
  (error) => {
    if (error.response?.status === 401 && typeof window !== 'undefined') {
      const url = error.config?.url || '';
      const isAuthAction =
        url.includes('/auth/login.php') ||
        url.includes('/auth/register.php') ||
        url.includes('/auth/otp-verify.php') ||
        url.includes('/auth/change-password.php') ||
        url.includes('/auth/profile.php');
      if (!isAuthAction) {
        window.dispatchEvent(new CustomEvent('hs:unauthorized'));
      }
    }
    return Promise.reject(error);
  }
);

export default api;
