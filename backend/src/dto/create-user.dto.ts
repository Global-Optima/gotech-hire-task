import { IsString, IsNotEmpty, MinLength, MaxLength } from 'class-validator';

// This DTO is defined but never used - controllers use `body: any` instead
export class CreateUserDto {
  @IsString()
  @IsNotEmpty()
  @MinLength(3, { message: 'Username must be at least 3 characters long' })
  @MaxLength(20)
  username: string;

  @IsString()
  @IsNotEmpty()
  @MinLength(8)
  password: string;
}
