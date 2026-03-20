import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../entities/user.entity';

// Сервис users отвечает только за чтение безопасной информации о пользователях.
@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
  ) {}

  // Возвращаем whitelist полей, чтобы не отдавать password и другие чувствительные данные.
  async getUsersSafe(): Promise<Array<{ id: number; username: string; createdAt: Date }>> {
    return this.userRepository.find({
      select: {
        id: true,
        username: true,
        createdAt: true,
      },
      order: {
        id: 'ASC',
      },
    });
  }
}
