import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as crypto from 'crypto';
import * as jwt from 'jsonwebtoken';
import { Repository } from 'typeorm';
import { JWT_EXPIRES_IN } from '../common/constants';
import { getJwtSecret } from '../common/config';
import { AuthenticatedUser } from '../common/types/authenticated-user.interface';
import { User } from '../entities/user.entity';
import { AuthCredentialsDto } from './dto/auth-credentials.dto';
import { AuthResponse } from './types/auth-response.interface';

const PASSWORD_SALT_BYTES = 16;
const PASSWORD_KEY_LENGTH = 64;
const PASSWORD_SEPARATOR = ':';

interface TokenPayload {
  sub: number;
  username: string;
}

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  async register({ username, password }: AuthCredentialsDto): Promise<AuthResponse> {
    const existingUser = await this.userRepository.findOne({
      where: { username },
      select: ['id'],
    });

    if (existingUser) {
      throw new ConflictException('Username is already taken');
    }

    const user = this.userRepository.create({
      username,
      password: this.hashPassword(password),
    });
    const savedUser = await this.userRepository.save(user);

    return this.createAuthResponse(savedUser);
  }

  async login({ username, password }: AuthCredentialsDto): Promise<AuthResponse> {
    const user = await this.userRepository.findOne({
      where: { username },
      select: ['id', 'username', 'password', 'role', 'createdAt'],
    });

    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const isValidPassword = await this.verifyPassword(user, password);
    if (!isValidPassword) {
      throw new UnauthorizedException('Invalid credentials');
    }

    return this.createAuthResponse(user);
  }

  verifyToken(token: string): AuthenticatedUser | null {
    try {
      const decoded = jwt.verify(token, getJwtSecret()) as unknown as TokenPayload;

      if (!decoded.sub || !decoded.username) {
        return null;
      }

      return {
        userId: decoded.sub,
        username: decoded.username,
      };
    } catch {
      return null;
    }
  }

  private createAuthResponse(user: Pick<User, 'id' | 'username'>): AuthResponse {
    return {
      token: jwt.sign(
        {
          sub: user.id,
          username: user.username,
        },
        getJwtSecret(),
        { expiresIn: JWT_EXPIRES_IN },
      ),
      userId: user.id,
      username: user.username,
    };
  }

  private hashPassword(password: string): string {
    const salt = crypto.randomBytes(PASSWORD_SALT_BYTES).toString('hex');
    const hash = crypto.scryptSync(password, salt, PASSWORD_KEY_LENGTH).toString('hex');
    return `${salt}${PASSWORD_SEPARATOR}${hash}`;
  }

  private async verifyPassword(user: User, candidatePassword: string): Promise<boolean> {
    if (!user.password) {
      return false;
    }

    if (!user.password.includes(PASSWORD_SEPARATOR)) {
      const legacyHash = crypto.createHash('md5').update(candidatePassword).digest('hex');
      if (legacyHash !== user.password) {
        return false;
      }

      user.password = this.hashPassword(candidatePassword);
      await this.userRepository.save(user);
      return true;
    }

    const [salt, storedHash] = user.password.split(PASSWORD_SEPARATOR);
    if (!salt || !storedHash) {
      return false;
    }

    const derivedHash = crypto.scryptSync(candidatePassword, salt, PASSWORD_KEY_LENGTH);
    const storedHashBuffer = Buffer.from(storedHash, 'hex');

    return (
      storedHashBuffer.length === derivedHash.length &&
      crypto.timingSafeEqual(storedHashBuffer, derivedHash)
    );
  }
}
