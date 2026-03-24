import { IsString, MinLength, MaxLength } from 'class-validator';

// DTO описывает тело запроса для регистрации и логина.
export class AuthDto {
  // Username ограничен по длине, чтобы не хранить слишком короткие и слишком длинные имена.
  @IsString({ message: 'Username must be a string' })
  @MinLength(3, { message: 'Username must be at least 3 characters long' })
  @MaxLength(20, { message: 'Username must be at most 20 characters long' })
  username: string;

  // Пароль валидируется на уровне framework до попадания в сервис.
  @IsString({ message: 'Password must be a string' })
  @MinLength(8, { message: 'Password must be at least 8 characters long' })
  @MaxLength(64, { message: 'Password must be at most 64 characters long' })
  password: string;
}
