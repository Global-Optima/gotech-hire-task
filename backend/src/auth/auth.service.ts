import { Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../entities/user.entity';
import * as jwt from 'jsonwebtoken';
import * as bcrypt from 'bcrypt';
import { JWT_CONFIG, BCRYPT_CONFIG, USER_ROLE } from '../common/constants';
import { AuthResponseDto, TokenPayload } from './dto/auth-response.dto';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  private hashPassword(password: string): string {
    return bcrypt.hashSync(password, BCRYPT_CONFIG.SALT_ROUNDS);
  }

  private verifyPassword(password: string, hashedPassword: string): boolean {
    return bcrypt.compareSync(password, hashedPassword);
  }

  private generateToken(payload: TokenPayload): string {
    return jwt.sign(payload, JWT_CONFIG.SECRET, { expiresIn: JWT_CONFIG.EXPIRES_IN });
  }

  async register(registerDto: RegisterDto): Promise<AuthResponseDto> {
    const { username, password, role } = registerDto;
    
    const hashedPassword = this.hashPassword(password);
    const user = this.userRepository.create({ 
      username, 
      password: hashedPassword,
      role: role || USER_ROLE.USER,
    });
    const saved = await this.userRepository.save(user);
    
    const token = this.generateToken({ userId: saved.id, username });
    return { token, userId: saved.id };
  }

  async login(loginDto: LoginDto): Promise<AuthResponseDto | null> {
    const { username, password } = loginDto;
    
    const user = await this.userRepository.findOne({ where: { username } });
    if (!user || !this.verifyPassword(password, user.password)) {
      return null;
    }
    
    const token = this.generateToken({ userId: user.id, username });
    return { token, userId: user.id };
  }

  async refreshToken(token: string): Promise<AuthResponseDto | null> {
    try {
      const decoded = jwt.verify(token, JWT_CONFIG.SECRET) as TokenPayload;
      
      const user = await this.userRepository.findOne({ where: { id: decoded.userId } });
      if (!user) {
        return null;
      }
      
      const newToken = this.generateToken({ 
        userId: user.id, 
        username: user.username,
      });
      
      return { token: newToken, userId: user.id };
    } catch (error) {
      return null;
    }
  }

  verifyToken(token: string): TokenPayload | null {
    try {
      return jwt.verify(token, JWT_CONFIG.SECRET) as TokenPayload;
    } catch (error) {
      return null;
    }
  }
}
