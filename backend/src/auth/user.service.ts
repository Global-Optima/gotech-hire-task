import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../entities/user.entity';

export interface UserSafeData {
  id: number;
  username: string;
  role: string;
  createdAt: Date;
}

@Injectable()
export class UserService {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
  ) {}

  async getCurrentUser(userId: number): Promise<UserSafeData | null> {
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) return null;
    
    return {
      id: user.id,
      username: user.username,
      role: user.role,
      createdAt: user.createdAt
    };
  }

  async getAllUsers(): Promise<UserSafeData[]> {
    const users = await this.userRepository.find();
    return users.map(user => ({
      id: user.id,
      username: user.username,
      role: user.role,
      createdAt: user.createdAt
    }));
  }
}
