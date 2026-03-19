import { Controller, Post, Get, Body, UseGuards, NotFoundException } from '@nestjs/common';
import { AuthService } from './auth.service';
import { CreateUserDto } from './dto/create-user.dto';
import { JwtAuthGuard } from './auth.guard';
import { CurrentUser } from './current-user.decorator'; 

@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @Post('register')
  async register(@Body() dto: CreateUserDto) {
    return this.authService.register(dto.username, dto.password);
  }

  @Post('login')
  async login(@Body() dto: CreateUserDto) {
    return this.authService.login(dto.username, dto.password);
  }

  @UseGuards(JwtAuthGuard)
  @Get('me')
  async getMe(@CurrentUser() user: { userId: number; username: string }) { 
    const foundUser = await this.authService.getUserById(user.userId);
    if (!foundUser) {
      throw new NotFoundException('User not found');
    }
    return { id: foundUser.id, username: foundUser.username, role: foundUser.role };
  }
}