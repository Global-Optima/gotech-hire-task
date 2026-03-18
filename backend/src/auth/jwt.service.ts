import { Injectable } from '@nestjs/common';
import { sign, verify, SignOptions, VerifyOptions } from 'jsonwebtoken';

export interface JwtPayload {
  userId: number;
  username: string;
  iat?: number;
  exp?: number;
}

@Injectable()
export class JwtService {
  private readonly jwtSecret: string;
  private readonly jwtExpiration: string;

  constructor() {
    this.jwtSecret = process.env.JWT_SECRET || 'supersecret';
    this.jwtExpiration = process.env.JWT_EXPIRATION || '24h';
  }

  signToken(payload: Omit<JwtPayload, 'iat' | 'exp'>): string {
    const options: SignOptions = {
      expiresIn: this.jwtExpiration,
      issuer: 'gotech-chat',
      audience: 'gotech-chat-users',
    };

    return sign(payload, this.jwtSecret, options);
  }

  verifyToken(token: string): JwtPayload | null {
    try {
      const options: VerifyOptions = {
        issuer: 'gotech-chat',
        audience: 'gotech-chat-users',
      };

      const decoded = verify(token, this.jwtSecret, options) as JwtPayload;
      return decoded;
    } catch (error) {
      return null;
    }
  }

  extractTokenFromHeader(authHeader: string): string | null {
    if (!authHeader) {
      return null;
    }

    const parts = authHeader.split(' ');
    if (parts.length !== 2 || parts[0] !== 'Bearer') {
      return null;
    }

    return parts[1];
  }
}
