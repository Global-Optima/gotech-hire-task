import { JwtPayload } from 'jsonwebtoken';

// Ответ auth endpoint'ов после успешного логина/регистрации.
export interface AuthResponse {
  token: string;
  userId: number;
}

// Payload токена после верификации на сервере.
export interface AuthTokenPayload extends JwtPayload {
  userId: number;
  username: string;
}
