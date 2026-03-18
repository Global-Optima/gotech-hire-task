import { Body, Controller, Post } from '@nestjs/common';
import { AuthCredentialsDto } from './dto/auth-credentials.dto';
import { AuthService } from './auth.service';
import { AuthResponse } from './types/auth-response.interface';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  register(@Body() credentials: AuthCredentialsDto): Promise<AuthResponse> {
    return this.authService.register(credentials);
  }

  @Post('login')
  login(@Body() credentials: AuthCredentialsDto): Promise<AuthResponse> {
    return this.authService.login(credentials);
  }
}
