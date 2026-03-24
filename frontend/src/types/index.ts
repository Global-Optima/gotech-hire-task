export interface User {
  id: number;
  username: string;
  role?: string;
  createdAt?: string;
}

export interface Room {
  id: number;
  name: string;
  description?: string;
  createdAt?: string;
}

export interface Message {
  id: number;
  content: string;
  roomId: number;
  userId: number;
  username: string;
  senderName?: string;
  createdAt: string;
}

export interface AuthResponse {
  token: string;
  userId: number;
}

export interface LoginCredentials {
  username: string;
  password: string;
}

export interface RegisterCredentials extends LoginCredentials {
  role?: string;
}

export interface ApiError {
  error: string;
  message?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface ConnectionState {
  status: typeof import('../constants').CONNECTION_STATUS[keyof typeof import('../constants').CONNECTION_STATUS];
  isConnected: boolean;
}
