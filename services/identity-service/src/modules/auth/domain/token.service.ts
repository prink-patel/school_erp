import { createHash } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import type { UserRole } from '@shivvilon/shared-types';
import jwt from 'jsonwebtoken';

export interface AccessTokenPayload {
  sub: string;
  email: string;
  memberships: Array<{
    tenantId: string;
    schoolId?: string | null;
    campusId?: string | null;
    role: UserRole;
  }>;
}

export interface RefreshTokenPayload {
  sub: string;
  sessionId: string;
  type: 'refresh';
}

@Injectable()
export class TokenService {
  private getAccessSecret(): string {
    return process.env.JWT_ACCESS_SECRET ?? 'dev-only-access-secret-change-me';
  }

  private getRefreshSecret(): string {
    return process.env.JWT_REFRESH_SECRET ?? 'dev-only-refresh-secret-change-me';
  }

  signAccessToken(payload: AccessTokenPayload): string {
    const expiresIn = (process.env.JWT_ACCESS_TTL ?? '15m') as jwt.SignOptions['expiresIn'];
    return jwt.sign(payload, this.getAccessSecret(), {
      expiresIn,
      issuer: 'shivvilon-identity-service',
    });
  }

  signRefreshToken(payload: RefreshTokenPayload): string {
    const expiresIn = (process.env.JWT_REFRESH_TTL ?? '7d') as jwt.SignOptions['expiresIn'];
    return jwt.sign(payload, this.getRefreshSecret(), {
      expiresIn,
      issuer: 'shivvilon-identity-service',
    });
  }

  verifyAccessToken(token: string): AccessTokenPayload {
    return jwt.verify(token, this.getAccessSecret(), {
      issuer: 'shivvilon-identity-service',
    }) as AccessTokenPayload;
  }

  verifyRefreshToken(token: string): RefreshTokenPayload {
    return jwt.verify(token, this.getRefreshSecret(), {
      issuer: 'shivvilon-identity-service',
    }) as RefreshTokenPayload;
  }

  hashToken(rawToken: string): string {
    return createHash('sha256').update(rawToken).digest('hex');
  }
}
