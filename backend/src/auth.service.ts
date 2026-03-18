import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../entities/user.entity';
import { JwtService, JwtPayload } from './jwt.service';

export interface AuthResult {
  token: string;
  userId: number;
}

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
    private jwtService: JwtService,
  ) {}

  async register(username: string, password: string): Promise<AuthResult> {
    const existingUser = await this.userRepository.findOne({ where: { username } });
    if (existingUser) {
      throw new Error('User already exists');
    }

    const hashedPassword = await this.hashPassword(password);
    const user = this.userRepository.create({
      username,
      password: hashedPassword,
      role: 'user',
    });

    const savedUser = await this.userRepository.save(user);

    const payload: JwtPayload = {
      userId: savedUser.id,
      username: savedUser.username,
    };

    return {
      token: this.jwtService.signToken(payload),
      userId: savedUser.id,
    };
  }

  async login(username: string, password: string): Promise<AuthResult | null> {
    const user = await this.userRepository.findOne({ where: { username } });
    if (!user) {
      return null;
    }

    const isPasswordValid = await this.comparePassword(password, user.password);
    if (!isPasswordValid) {
      return null;
    }

    const payload: JwtPayload = {
      userId: user.id,
      username: user.username,
    };

    return {
      token: this.jwtService.signToken(payload),
      userId: user.id,
    };
  }

  verifyToken(token: string): JwtPayload | null {
    return this.jwtService.verifyToken(token);
  }

  private async hashPassword(password: string): Promise<string> {
    const bcrypt = require('bcrypt');
    const saltRounds = 10;
    return bcrypt.hash(password, saltRounds);
  }

  private async comparePassword(password: string, hashedPassword: string): Promise<boolean> {
    const bcrypt = require('bcrypt');
    return bcrypt.compare(password, hashedPassword);
  }
}
