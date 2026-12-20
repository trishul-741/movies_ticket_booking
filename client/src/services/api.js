import axios from 'axios';
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1',
  withCredentials: true,
  timeout: 15000,
});
let csrf;
export async function bootstrap() {
  await api.get('/health');
  csrf = (await api.get('/auth/csrf')).data.data.csrfToken;
}
api.interceptors.request.use((config) => {
  if (!['get', 'head', 'options'].includes(config.method))
    config.headers['X-CSRF-Token'] = csrf;
  return config;
});
export const errorMessage = (e) =>
  e.response?.data?.error?.message || e.message || 'Request failed';
export const money = (n) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(n);
export const time = (d) =>
  new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Kolkata',
  }).format(new Date(d));
