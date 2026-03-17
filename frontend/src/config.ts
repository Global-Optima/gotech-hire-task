export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';
export const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || API_URL;
export const MESSAGE_PAGE_LIMIT = 50;
export const STORAGE_KEYS = {
  token: 'token',
  userId: 'userId',
  username: 'username',
} as const;
