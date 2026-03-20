// Префикс стандартного HTTP Authorization Bearer token.
export const AUTH_HEADER_PREFIX = 'Bearer ';
// Время жизни JWT для логина/регистрации.
export const JWT_EXPIRES_IN = '24h';
// Fallback нужен для локального запуска, если переменная окружения не задана.
export const FALLBACK_JWT_SECRET = 'change-me-in-production';

// Префикс имени Socket.IO комнаты, чтобы не смешивать room ids с другими каналами.
export const ROOM_PREFIX = 'room_';

// Значения по умолчанию для пагинации истории сообщений.
export const DEFAULT_MESSAGE_LIMIT = 50;
export const MAX_MESSAGE_LIMIT = 100;
export const DEFAULT_MESSAGE_OFFSET = 0;
