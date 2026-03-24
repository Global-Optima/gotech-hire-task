import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { AuthService } from './auth.service';
import { AUTH_HEADER_PREFIX } from '../constants';

// Проверяет JWT из заголовка Authorization и кладёт payload в request.user.
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private authService: AuthService) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const auth: string = request.headers['authorization'] ?? '';
    const token = auth.replace(AUTH_HEADER_PREFIX, '');
    const payload = this.authService.verifyToken(token);

    if (!payload) {
      throw new UnauthorizedException('Unauthorized');
    }

    request.user = payload;
    return true;
  }
}
