import {
  CanActivate,
  ExecutionContext,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';

export interface AuthenticatedUser {
  id: string;
}

export interface AuthenticatedRequest extends Request {
  user: AuthenticatedUser;
}

@Injectable()
export class SupabaseAuthGuard implements CanActivate {
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const authorization = request.headers.authorization;
    const token = authorization?.startsWith('Bearer ')
      ? authorization.slice('Bearer '.length).trim()
      : '';

    if (!token) {
      throw new UnauthorizedException('A valid bearer token is required.');
    }

    const supabaseUrl = process.env.SUPABASE_URL;
    const supabaseAnonKey = process.env.SUPABASE_ANON_KEY;

    if (!supabaseUrl || !supabaseAnonKey) {
      throw new ServiceUnavailableException('Authentication is not configured.');
    }

    let response: Response;
    try {
      response = await fetch(new URL('/auth/v1/user', supabaseUrl), {
        headers: {
          apikey: supabaseAnonKey,
          Authorization: `Bearer ${token}`,
        },
        cache: 'no-store',
      });
    } catch {
      throw new ServiceUnavailableException('Authentication service is unavailable.');
    }

    if (!response.ok) {
      throw new UnauthorizedException('The access token is invalid or expired.');
    }

    const user = (await response.json()) as { id?: unknown };
    if (typeof user.id !== 'string') {
      throw new UnauthorizedException('The access token did not identify a user.');
    }

    request.user = { id: user.id };
    return true;
  }
}
