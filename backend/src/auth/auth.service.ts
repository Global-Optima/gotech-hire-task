import { Injectable, BadRequestException, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../entities/user.entity';
import * as jwt from 'jsonwebtoken';
import * as bcrypt from 'bcryptjs';
import { AuthResponse, AuthTokenPayload } from '../types/auth.types';
import { FALLBACK_JWT_SECRET, JWT_EXPIRES_IN } from '../constants';

const JWT_SECRET = process.env.JWT_SECRET || FALLBACK_JWT_SECRET;
const BCRYPT_ROUNDS = 10;

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
  ) {}

  private async hashPassword(password: string): Promise<string> {
    // Пароль хешируется до сохранения в БД, хранить plaintext нельзя.
    return bcrypt.hash(password, BCRYPT_ROUNDS);
  }

  async register(username: string, password: string): Promise<AuthResponse> {
    // На регистрацию всегда создаем новый JWT после успешного сохранения пользователя.
    const hashed = await this.hashPassword(password);
    const user = this.userRepository.create({ username, password: hashed });
    let saved;
    try {
      saved = await this.userRepository.save(user);
    } catch (error: any) {
      // Обработка ошибки дублирования username (PostgreSQL код 23505 = unique violation).
      if (error.code === '23505') {
        throw new BadRequestException('Username already exists');
      }
      throw error;
    }
    const token = jwt.sign({ userId: saved.id, username }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
    return { token, userId: saved.id };
  }

  async login(username: string, password: string): Promise<AuthResponse> {
    // Возвращаем понятные HTTP-ошибки для отсутствующего пользователя и неверного пароля.
    const user = await this.userRepository.findOne({ where: { username } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const isValid = await bcrypt.compare(password, user.password);
    if (!isValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const token = jwt.sign({ userId: user.id, username }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
    return { token, userId: user.id };
  }

  verifyToken(token: string): AuthTokenPayload | null {
    try {
      // Возвращаем null вместо throw, чтобы вызывающий код централизованно обрабатывал Unauthorized.
      const payload = jwt.verify(token, JWT_SECRET);
      if (typeof payload === 'string') {
        return null;
      }
      return payload as AuthTokenPayload;
    } catch {
      return null;
    }
  }
}
