import { Injectable, BadRequestException, UnauthorizedException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './entities/user.entity';
import * as jwt from 'jsonwebtoken';
import * as bcrypt from 'bcryptjs';
const BCRYPT_ROUNDS = 10;

export interface AuthPayload {
  token: string;
  userId: number;
}

export interface JwtPayload {
  userId: number;
  username: string;
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private readonly jwtSecret: string;

  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
  ) {
    this.jwtSecret = process.env.JWT_SECRET || 'change-me-in-production';
  }

  async register(username: string, password: string): Promise<AuthPayload> {
    if (username.length < 3) {
      throw new BadRequestException('Username must be at least 3 characters');
    }

    const existing = await this.userRepository.findOne({ where: { username } });
    if (existing) {
      throw new BadRequestException('Username already taken');
    }

    const hashed = await bcrypt.hash(password, BCRYPT_ROUNDS);
    const user = this.userRepository.create({ username, password: hashed });
    const saved = await this.userRepository.save(user);

    this.logger.log(`User registered: ${username}`);

    const token = jwt.sign(
      { userId: saved.id, username } as JwtPayload,
      this.jwtSecret,
      { expiresIn: '24h' },
    );
    return { token, userId: saved.id };
  }

  async login(username: string, password: string): Promise<AuthPayload> {
    const user = await this.userRepository
      .createQueryBuilder('user')
      .addSelect('user.password')
      .where('user.username = :username', { username })
      .getOne();

    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      throw new UnauthorizedException('Invalid credentials');
    }

    this.logger.log(`User logged in: ${username}`);

    const token = jwt.sign(
      { userId: user.id, username } as JwtPayload,
      this.jwtSecret,
      { expiresIn: '24h' },
    );
    return { token, userId: user.id };
  }

  verifyToken(token: string): JwtPayload | null {
    try {
      return jwt.verify(token, this.jwtSecret) as JwtPayload;
    } catch {
      return null;
    }
  }

  async getUserById(id: number): Promise<User | null> {
    return this.userRepository.findOne({ where: { id } });
  }
}
