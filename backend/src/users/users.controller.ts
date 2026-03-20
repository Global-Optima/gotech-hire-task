import { Controller, Get, UseGuards } from '@nestjs/common';
import { UsersService } from './users.service';
import { AuthGuard } from '../auth/auth.guard';

// Контроллер users отдает только безопасные пользовательские данные.
@Controller()
export class UsersController {
  constructor(private usersService: UsersService) {}

  // Список пользователей доступен только авторизованному клиенту.
  @UseGuards(AuthGuard)
  @Get('users')
  async getUsers() {
    return this.usersService.getUsersSafe();
  }
}
