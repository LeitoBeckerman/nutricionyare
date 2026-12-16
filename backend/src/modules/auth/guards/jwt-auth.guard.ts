import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { Request } from 'express';

export interface AuthenticatedRequest extends Request {
  user: {
    professionalId: string;
    email: string;
  };
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly jwtService: JwtService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const [scheme, token] = request.headers.authorization?.split(' ') ?? [];
    if (scheme !== 'Bearer' || !token) {
      throw new UnauthorizedException('Iniciá sesión para continuar.');
    }

    try {
      const payload = await this.jwtService.verifyAsync<{ sub: string; email: string }>(token);
      if (!/^\d+$/.test(payload.sub) || !payload.email) {
        throw new UnauthorizedException();
      }
      request.user = { professionalId: payload.sub, email: payload.email };
      return true;
    } catch {
      throw new UnauthorizedException('La sesión no es válida o expiró. Iniciá sesión nuevamente.');
    }
  }
}
