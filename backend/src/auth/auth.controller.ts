import { Controller, Post, Get, Body, UseGuards, Req, NotFoundException } from '@nestjs/common';
import { AuthService } from './auth.service';
import { CreateUserDto } from './dto/create-user.dto';
import { JwtAuthGuard } from './auth.guard';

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
  async getMe(@Req() req: { user: { userId: number; username: string } }) {
    const user = await this.authService.getUserById(req.user.userId);
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return { id: user.id, username: user.username, role: user.role };
  }
}
