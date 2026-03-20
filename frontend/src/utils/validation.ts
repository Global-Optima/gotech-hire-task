// Валидация формы логина/регистрации.

export interface ValidationErrors {
  username?: string;
  password?: string;
}

export function validateCredentials(username: string, password: string): ValidationErrors {
  const errors: ValidationErrors = {};

  if (!username || username.trim().length === 0) {
    errors.username = 'Username не может быть пустым';
  } else if (username.length < 3) {
    errors.username = 'Username должен быть минимум 3 символа';
  } else if (username.length > 20) {
    errors.username = 'Username не должен быть больше 20 символов';
  }

  if (!password || password.length === 0) {
    errors.password = 'Password не может быть пустым';
  } else if (password.length < 8) {
    errors.password = 'Password должен быть минимум 8 символов';
  } else if (password.length > 64) {
    errors.password = 'Password не должен быть больше 64 символов';
  }

  return errors;
}

export function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  if (typeof error === 'string') {
    return error;
  }
  return 'Неизвестная ошибка';
}
