import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

// DTO валидирует тело запроса на создание комнаты.
export class CreateRoomDto {
  // Имя комнаты обязательно и ограничено по длине.
  @IsString({ message: 'Name must be a string' })
  @MinLength(1, { message: 'Name must be at least 1 character long' })
  @MaxLength(50, { message: 'Name must be at most 50 characters long' })
  name: string;

  // Описание необязательно, но не должно быть слишком длинным.
  @IsOptional( { message: 'Description is optional' })
  @IsString({ message: 'Description must be a string' })
  @MaxLength(200, { message: 'Description must be at most 200 characters long' })
  description?: string;
}
