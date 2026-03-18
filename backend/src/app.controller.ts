import { Controller, Get, Post, Body, Param, HttpException, HttpStatus } from '@nestjs/common';
import { AuthService } from './auth.service';
import { UserService, UserSafeData } from './auth/user.service';
import { CreateUserDto } from './dto/create-user.dto';
import { LoginDto } from './dto/login.dto';

interface AuthResponse {
  token: string;
  userId: number;
}

@Controller()
export class AppController {
  constructor(
    private authService: AuthService,
    private userService: UserService,
  ) {}

  @Post('auth/register')
  async register(@Body() registerDto: CreateUserDto): Promise<AuthResponse> {
    return this.authService.register(registerDto.username, registerDto.password);
  }

  @Post('auth/login')
  async login(@Body() loginDto: LoginDto): Promise<AuthResponse> {
    const result = await this.authService.login(loginDto.username, loginDto.password);
    if (!result) {
      throw new HttpException('Invalid credentials', HttpStatus.UNAUTHORIZED);
    }
    return result;
  }

  @Get('users')
  async getUsers(): Promise<UserSafeData[]> {
    return this.userService.getAllUsers();
  }
}
