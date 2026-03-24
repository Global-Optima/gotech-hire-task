export const JWT_CONFIG = {
  SECRET: process.env.JWT_SECRET || 'fallback-secret-change-in-production',
  EXPIRES_IN: '24h',
} as const;

export const DB_CONFIG = {
  HOST: process.env.DB_HOST || 'localhost',
  PORT: parseInt(process.env.DB_PORT || '5432', 10),
  USERNAME: process.env.DB_USERNAME || 'postgres',
  PASSWORD: process.env.DB_PASSWORD || 'postgres',
  DATABASE: process.env.DB_NAME || 'chatdb',
} as const;

export const BCRYPT_CONFIG = {
  SALT_ROUNDS: 10,
} as const;

export const PAGINATION_CONFIG = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 50,
  MAX_LIMIT: 100,
} as const;

export const ROOM_KEY_PREFIX = 'room_';

export const USER_ROLE = {
  USER: 'user',
  ADMIN: 'admin',
} as const;

export const MIN_USERNAME_LENGTH = 3;
export const MAX_USERNAME_LENGTH = 20;
export const MIN_PASSWORD_LENGTH = 8;
export const MAX_MESSAGE_LENGTH = 2000;
