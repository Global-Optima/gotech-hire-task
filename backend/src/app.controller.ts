import { Controller, Get, Post, Body, Param, Headers, HttpException, HttpStatus } from '@nestjs/common';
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

  @Get('users/me')
  async getCurrentUser(@Headers('authorization') auth: string): Promise<UserSafeData> {
    if (!auth) {
      throw new HttpException('Authorization required', HttpStatus.UNAUTHORIZED);
    }
    
    try {
      const token = auth.replace('Bearer ', '');
      const payload = this.authService.verifyToken(token);
      if (!payload) {
        throw new HttpException('Invalid token', HttpStatus.UNAUTHORIZED);
      }
      
      const user = await this.userService.getCurrentUser(payload.userId);
      if (!user) {
        throw new HttpException('User not found', HttpStatus.NOT_FOUND);
      }
      
      return user;
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException('Authentication failed', HttpStatus.UNAUTHORIZED);
    }
  }

  @Get('users')
  async getUsers(): Promise<UserSafeData[]> {
    return this.userService.getAllUsers();
  }
}
