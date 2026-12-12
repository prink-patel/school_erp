import { randomUUID } from 'node:crypto';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import type { UserRole } from '@shivvilon/shared-types';
import { verifyPassword } from '../../../common/password.util.js';
import { PrismaService } from '../../../database/prisma.service.js';
import { TokenService } from '../domain/token.service.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tokenService: TokenService,
  ) {}

  async login(input: {
    email: string;
    password: string;
    userAgent?: string;
    ipAddress?: string;
  }) {
    const user = await this.prisma.user.findUnique({
      where: { email: input.email.toLowerCase() },
      include: {
        memberships: {
          where: { isActive: true },
        },
      },
    });

    if (!user || !user.isActive) {
      throw new UnauthorizedException({
        code: 'INVALID_CREDENTIALS',
        message: 'Invalid email or password',
      });
    }

    const passwordValid = await verifyPassword(input.password, user.passwordHash);
    if (!passwordValid) {
      throw new UnauthorizedException({
        code: 'INVALID_CREDENTIALS',
        message: 'Invalid email or password',
      });
    }

    const sessionId = randomUUID();
    const refreshToken = this.tokenService.signRefreshToken({
      sub: user.id,
      sessionId,
      type: 'refresh',
    });

    await this.prisma.session.create({
      data: {
        id: sessionId,
        userId: user.id,
        refreshTokenHash: this.tokenService.hashToken(refreshToken),
        userAgent: input.userAgent,
        ipAddress: input.ipAddress,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    });

    const memberships = user.memberships.map((m) => ({
      tenantId: m.tenantId,
      schoolId: m.schoolId,
      campusId: m.campusId,
      role: m.role as UserRole,
    }));

    const accessToken = this.tokenService.signAccessToken({
      sub: user.id,
      email: user.email,
      memberships,
    });

    return {
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        memberships,
      },
    };
  }

  async refresh(refreshToken: string) {
    let decoded;
    try {
      decoded = this.tokenService.verifyRefreshToken(refreshToken);
    } catch {
      throw new UnauthorizedException({
        code: 'INVALID_REFRESH_TOKEN',
        message: 'Refresh token is invalid or expired',
      });
    }

    const session = await this.prisma.session.findUnique({
      where: { id: decoded.sessionId },
      include: {
        user: {
          include: { memberships: { where: { isActive: true } } },
        },
      },
    });

    if (
      !session ||
      session.revokedAt ||
      session.expiresAt < new Date() ||
      session.refreshTokenHash !== this.tokenService.hashToken(refreshToken) ||
      !session.user.isActive
    ) {
      throw new UnauthorizedException({
        code: 'SESSION_REVOKED',
        message: 'Session is no longer active',
      });
    }

    const newRefreshToken = this.tokenService.signRefreshToken({
      sub: session.user.id,
      sessionId: session.id,
      type: 'refresh',
    });

    await this.prisma.session.update({
      where: { id: session.id },
      data: {
        refreshTokenHash: this.tokenService.hashToken(newRefreshToken),
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    });

    const memberships = session.user.memberships.map((m) => ({
      tenantId: m.tenantId,
      schoolId: m.schoolId,
      campusId: m.campusId,
      role: m.role as UserRole,
    }));

    const accessToken = this.tokenService.signAccessToken({
      sub: session.user.id,
      email: session.user.email,
      memberships,
    });

    return { accessToken, refreshToken: newRefreshToken };
  }

  async logout(refreshToken: string): Promise<{ loggedOut: true }> {
    try {
      const decoded = this.tokenService.verifyRefreshToken(refreshToken);
      await this.prisma.session.updateMany({
        where: { id: decoded.sessionId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    } catch {
      // Idempotent logout
    }
    return { loggedOut: true };
  }

  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { memberships: { where: { isActive: true } } },
    });
    if (!user) {
      throw new UnauthorizedException({ code: 'USER_NOT_FOUND', message: 'User not found' });
    }
    return {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      phone: user.phone,
      memberships: user.memberships,
    };
  }
}
