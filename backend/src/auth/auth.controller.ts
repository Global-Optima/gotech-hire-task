import { Body, Controller, Post } from '@nestjs/common';
import { AuthService } from './auth.service';
import { AuthDto } from './dto/auth.dto';

// Контроллер auth обрабатывает регистрацию и логин по HTTP.
@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  // Регистрирует пользователя и сразу возвращает JWT.
  @Post('register')
  async register(@Body() body: AuthDto) {
    const { username, password } = body;
    return this.authService.register(username, password);
  }

  // Логин проверяет пару username/password и возвращает токен при успехе.
  @Post('login')
  async login(@Body() body: AuthDto) {
    const { username, password } = body;
    return this.authService.login(username, password);
  }
}
