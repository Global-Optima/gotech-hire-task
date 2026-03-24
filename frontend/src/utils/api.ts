import { API_URL } from '../constants';
import type { AuthResponse, User, Room, Message, PaginatedResponse, ApiError } from '../types';

class ApiErrorClass extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = 'ApiError';
  }
}

async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const error: ApiError = await response.json();
    throw new ApiErrorClass(response.status, error.error || 'Unknown error');
  }
  return response.json();
}

function getAuthHeaders(): HeadersInit {
  const token = localStorage.getItem('token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export const api = {
  auth: {
    login: async (username: string, password: string): Promise<AuthResponse> => {
      const response = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      return handleResponse<AuthResponse>(response);
    },

    register: async (username: string, password: string): Promise<AuthResponse> => {
      const response = await fetch(`${API_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      return handleResponse<AuthResponse>(response);
    },

    refreshToken: async (token: string): Promise<AuthResponse> => {
      const response = await fetch(`${API_URL}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token }),
      });
      return handleResponse<AuthResponse>(response);
    },
  },

  users: {
    getAll: async (): Promise<User[]> => {
      const response = await fetch(`${API_URL}/users`, {
        headers: getAuthHeaders(),
      });
      return handleResponse<User[]>(response);
    },

    getCurrent: async (): Promise<User | null> => {
      const response = await fetch(`${API_URL}/users`, {
        headers: getAuthHeaders(),
      });
      const users = await handleResponse<User[]>(response);
      const userId = localStorage.getItem('userId');
      return users.find((u) => u.id === Number(userId)) || null;
    },
  },

  rooms: {
    getAll: async (): Promise<Room[]> => {
      const response = await fetch(`${API_URL}/chat/rooms`, {
        headers: getAuthHeaders(),
      });
      return handleResponse<Room[]>(response);
    },

    create: async (name: string, description?: string): Promise<Room> => {
      const response = await fetch(`${API_URL}/chat/rooms`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ name, description }),
      });
      return handleResponse<Room>(response);
    },
  },

  messages: {
    getByRoom: async (roomId: number, page = 1, limit = 50): Promise<PaginatedResponse<Message>> => {
      const response = await fetch(
        `${API_URL}/chat/rooms/${roomId}/messages?page=${page}&limit=${limit}`,
        { headers: getAuthHeaders() }
      );
      return handleResponse<PaginatedResponse<Message>>(response);
    },
  },
};

export { ApiErrorClass };
