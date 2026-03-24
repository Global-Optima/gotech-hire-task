import { IsString, MinLength, MaxLength } from 'class-validator';
import { MIN_USERNAME_LENGTH, MAX_USERNAME_LENGTH, MIN_PASSWORD_LENGTH } from '../../common/constants';

export class LoginDto {
  @IsString()
  @MinLength(MIN_USERNAME_LENGTH)
  @MaxLength(MAX_USERNAME_LENGTH)
  username: string;

  @IsString()
  @MinLength(MIN_PASSWORD_LENGTH)
  password: string;
}
