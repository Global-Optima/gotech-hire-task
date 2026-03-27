import {
  ConflictException,
  Injectable,
  InternalServerErrorException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as crypto from 'crypto';
import * as jwt from 'jsonwebtoken';
import { promisify } from 'util';
import { Repository } from 'typeorm';
import { User } from '../entities/user.entity';
import { AuthTokenPayload } from '../common/auth-token-payload.interface';

const scryptAsync = promisify(crypto.scrypt);
const PASSWORD_HASH_BYTES = 64;
const PASSWORD_HASH_SEPARATOR = ':';
const LEGACY_MD5_ENCODING = 'hex';

export interface AuthResponse {
  token: string;
  userId: number;
}

export interface PublicUser {
  id: number;
  username: string;
  role: string;
  createdAt: Date;
}

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  async register(username: string, password: string): Promise<AuthResponse> {
    const existingUser = await this.userRepository.findOne({ where: { username } });

    if (existingUser) {
      throw new ConflictException('Username already exists');
    }

    const hashedPassword = await this.hashPassword(password);
    const user = this.userRepository.create({ username, password: hashedPassword });
    const savedUser = await this.userRepository.save(user);

    return this.buildAuthResponse(savedUser);
  }

  async login(username: string, password: string): Promise<AuthResponse> {
    const user = await this.userRepository
      .createQueryBuilder('user')
      .addSelect('user.password')
      .where('user.username = :username', { username })
      .getOne();

    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const isPasswordValid = await this.verifyPassword(password, user.password);

    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    if (this.isLegacyPasswordHash(user.password)) {
      user.password = await this.hashPassword(password);
      await this.userRepository.save(user);
    }

    return this.buildAuthResponse(user);
  }

  async getProfile(userId: number): Promise<PublicUser> {
    const user = await this.userRepository.findOne({ where: { id: userId } });

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    return {
      id: user.id,
      username: user.username,
      role: user.role,
      createdAt: user.createdAt,
    };
  }

  verifyToken(token: string): AuthTokenPayload | null {
    try {
      const decoded = jwt.verify(token, this.getJwtSecret());

      if (
        typeof decoded !== 'object' ||
        decoded === null ||
        typeof decoded.userId !== 'number' ||
        typeof decoded.username !== 'string' ||
        typeof decoded.role !== 'string'
      ) {
        return null;
      }

      return {
        userId: decoded.userId,
        username: decoded.username,
        role: decoded.role,
      };
    } catch {
      return null;
    }
  }

  private async hashPassword(password: string): Promise<string> {
    const salt = crypto.randomBytes(16).toString('hex');
    const derivedKey = (await scryptAsync(password, salt, PASSWORD_HASH_BYTES)) as Buffer;

    return `${salt}${PASSWORD_HASH_SEPARATOR}${derivedKey.toString('hex')}`;
  }

  private async verifyPassword(password: string, storedHash: string): Promise<boolean> {
    if (this.isLegacyPasswordHash(storedHash)) {
      if (!/^[a-f0-9]{32}$/i.test(storedHash)) {
        return false;
      }

      const derivedHash = crypto.createHash('md5').update(password).digest(LEGACY_MD5_ENCODING);
      return crypto.timingSafeEqual(
        Buffer.from(storedHash, LEGACY_MD5_ENCODING),
        Buffer.from(derivedHash, LEGACY_MD5_ENCODING),
      );
    }

    const [salt, hash] = storedHash.split(PASSWORD_HASH_SEPARATOR);

    if (!salt || !hash) {
      return false;
    }

    const derivedKey = (await scryptAsync(password, salt, PASSWORD_HASH_BYTES)) as Buffer;
    const storedBuffer = Buffer.from(hash, 'hex');

    if (storedBuffer.length !== derivedKey.length) {
      return false;
    }

    return crypto.timingSafeEqual(storedBuffer, derivedKey);
  }

  private isLegacyPasswordHash(storedHash: string): boolean {
    return !storedHash.includes(PASSWORD_HASH_SEPARATOR);
  }

  private buildAuthResponse(user: User): AuthResponse {
    const payload: AuthTokenPayload = {
      userId: user.id,
      username: user.username,
      role: user.role,
    };

    return {
      token: jwt.sign(payload, this.getJwtSecret(), { expiresIn: '24h' }),
      userId: user.id,
    };
  }

  private getJwtSecret(): string {
    const secret = process.env.JWT_SECRET;

    if (!secret) {
      throw new InternalServerErrorException('JWT_SECRET is not configured');
    }

    return secret;
  }
}
