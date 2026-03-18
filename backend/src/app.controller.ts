import { Controller, Get, Post, Body, Param } from '@nestjs/common';
import { AuthService } from './auth.service';
import { UserService, UserSafeData } from './auth/user.service';

interface RegisterBody {
  username: string;
  password: string;
}

interface LoginBody {
  username: string;
  password: string;
}

interface AuthResponse {
  token: string;
  userId: number;
}

interface ErrorResponse {
  error: string;
}

@Controller()
export class AppController {
  constructor(
    private authService: AuthService,
    private userService: UserService,
  ) {}

  @Post('auth/register')
  async register(@Body() body: RegisterBody): Promise<AuthResponse | ErrorResponse> {
    const { username, password } = body;
    if (!username || !password) {
      return { error: 'Username and password required' };
    }
    if (username.length < 3) {
      return { error: 'Username too short' };
    }
    return this.authService.register(username, password);
  }

  @Post('auth/login')
  async login(@Body() body: LoginBody): Promise<AuthResponse | ErrorResponse> {
    const { username, password } = body;
    const result = await this.authService.login(username, password);
    if (!result) {
      return { error: 'Invalid credentials' };
    }
    return result;
  }

  @Get('users')
  async getUsers(): Promise<UserSafeData[]> {
    return this.userService.getAllUsers();
  }
}
