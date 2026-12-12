import { randomUUID } from 'node:crypto';
import {
  All,
  Controller,
  ForbiddenException,
  Req,
  Res,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { type GatewayMembership, verifyTenantMembership } from '../common/tenant-guard.util.js';

interface AccessTokenClaims {
  sub: string;
  email: string;
  memberships: GatewayMembership[];
}

const PUBLIC_PATHS = new Set([
  '/api/v1/auth/login',
  '/api/v1/auth/refresh',
  '/api/v1/auth/logout',
]);

@Controller('api/v1')
export class GatewayProxyController {
  private readonly identityUrl =
    process.env.IDENTITY_SERVICE_URL ?? 'http://localhost:4001';
  private readonly tenantSchoolUrl =
    process.env.TENANT_SCHOOL_SERVICE_URL ?? 'http://localhost:4002';

  @All(['auth/*', 'users', 'users/*', 'tenants', 'tenants/*', 'schools', 'schools/*'])
  async proxy(@Req() req: Request, @Res() res: Response): Promise<void> {
    const correlationId =
      (req.headers['x-correlation-id'] as string | undefined) ?? randomUUID();
    const downstreamPath = req.originalUrl.replace(/^\/api\/v1/, '');

    const forwardHeaders: Record<string, string> = {
      'content-type': req.headers['content-type'] ?? 'application/json',
      'x-correlation-id': correlationId,
    };

    if (!PUBLIC_PATHS.has(req.path)) {
      const authHeader = req.headers.authorization;
      if (!authHeader?.startsWith('Bearer ')) {
        throw new UnauthorizedException({
          code: 'UNAUTHORIZED',
          message: 'Missing or invalid Bearer token',
        });
      }

      const token = authHeader.slice(7);
      let claims: AccessTokenClaims;
      try {
        claims = jwt.verify(
          token,
          process.env.JWT_ACCESS_SECRET ?? 'dev-only-access-secret-change-me',
          { issuer: 'shivvilon-identity-service' },
        ) as AccessTokenClaims;
      } catch {
        throw new UnauthorizedException({
          code: 'INVALID_TOKEN',
          message: 'Access token is invalid or expired',
        });
      }

      forwardHeaders['x-user-id'] = claims.sub;

      const requestedTenantId = req.headers['x-tenant-id'] as string | undefined;
      const requiresTenant = !req.path.startsWith('/api/v1/auth/me') && !req.path.startsWith('/api/v1/tenants');
      if (requiresTenant || requestedTenantId) {
        const tenantCheck = verifyTenantMembership(claims.memberships ?? [], requestedTenantId);
        if (!tenantCheck.allowed) {
          throw new ForbiddenException({
            code: tenantCheck.reason ?? 'TENANT_ACCESS_DENIED',
            message: 'Access to the requested tenant is denied',
          });
        }
        if (requestedTenantId) {
          forwardHeaders['x-tenant-id'] = requestedTenantId;
        }
        forwardHeaders['x-roles'] = tenantCheck.roles.join(',');
      }
    }

    const targetBase =
      downstreamPath.startsWith('/auth') || downstreamPath.startsWith('/users')
        ? this.identityUrl
        : this.tenantSchoolUrl;

    const targetUrl = `${targetBase}${downstreamPath}`;
    const hasBody = !['GET', 'HEAD'].includes(req.method.toUpperCase());

    const upstream = await fetch(targetUrl, {
      method: req.method,
      headers: forwardHeaders,
      body: hasBody ? JSON.stringify(req.body ?? {}) : undefined,
    });

    const text = await upstream.text();
    res.status(upstream.status);
    res.setHeader('x-correlation-id', correlationId);
    res.setHeader('content-type', upstream.headers.get('content-type') ?? 'application/json');
    res.send(text);
  }
}
