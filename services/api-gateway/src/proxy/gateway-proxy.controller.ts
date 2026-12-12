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
  private readonly admissionsStudentUrl =
    process.env.ADMISSIONS_STUDENT_SERVICE_URL ?? 'http://localhost:4003';
  private readonly academicUrl =
    process.env.ACADEMIC_SERVICE_URL ?? 'http://localhost:4004';
  private readonly documentUrl =
    process.env.DOCUMENT_SERVICE_URL ?? 'http://localhost:4005';
  private readonly attendanceUrl =
    process.env.ATTENDANCE_SERVICE_URL ?? 'http://localhost:4006';
  private readonly feesFinanceUrl =
    process.env.FEES_FINANCE_SERVICE_URL ?? 'http://localhost:4007';
  private readonly integrationUrl =
    process.env.INTEGRATION_SERVICE_URL ?? 'http://localhost:4008';
  private readonly examinationUrl =
    process.env.EXAMINATION_SERVICE_URL ?? 'http://localhost:4009';
  private readonly communicationUrl =
    process.env.COMMUNICATION_SERVICE_URL ?? 'http://localhost:4010';
  private readonly notificationUrl =
    process.env.NOTIFICATION_SERVICE_URL ?? 'http://localhost:4011';
  private readonly staffHrUrl =
    process.env.STAFF_HR_SERVICE_URL ?? 'http://localhost:4012';
  private readonly transportUrl =
    process.env.TRANSPORT_SERVICE_URL ?? 'http://localhost:4013';
  private readonly operationsUrl =
    process.env.LIBRARY_INVENTORY_SERVICE_URL ?? 'http://localhost:4014';
  private readonly reportingUrl =
    process.env.REPORTING_ANALYTICS_SERVICE_URL ?? 'http://localhost:4015';

  @All([
    'auth/*',
    'users',
    'users/*',
    'tenants',
    'tenants/*',
    'schools',
    'schools/*',
    'admissions/*',
    'students',
    'students/*',
    'academics/*',
    'attendance/*',
    'finance/*',
    'exams',
    'exams/*',
    'communications/*',
    'notifications/*',
    'hr/*',
    'transport/*',
    'operations/*',
    'reports/*',
    'integrations/*',
    'documents',
    'documents/*',
  ])
  async proxy(@Req() req: Request, @Res() res: Response): Promise<void> {
    const correlationId =
      (req.headers['x-correlation-id'] as string | undefined) ?? randomUUID();
    const downstreamPath = req.originalUrl.replace(/^\/api\/v1/, '');

    const forwardHeaders: Record<string, string> = {
      'content-type': req.headers['content-type'] ?? 'application/json',
      'x-correlation-id': correlationId,
    };

    const isSignedDownload = /^\/api\/v1\/documents\/[^/]+\/download$/.test(req.path);
    const isWebhook = req.path.startsWith('/api/v1/integrations/webhooks/');
    if (!PUBLIC_PATHS.has(req.path) && !isSignedDownload && !isWebhook) {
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
      const requiresTenant =
        !req.path.startsWith('/api/v1/auth/me') && !req.path.startsWith('/api/v1/tenants');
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

    let targetBase = this.tenantSchoolUrl;
    if (downstreamPath.startsWith('/auth') || downstreamPath.startsWith('/users')) {
      targetBase = this.identityUrl;
    } else if (
      downstreamPath.startsWith('/admissions') ||
      downstreamPath.startsWith('/students')
    ) {
      targetBase = this.admissionsStudentUrl;
    } else if (downstreamPath.startsWith('/academics')) {
      targetBase = this.academicUrl;
    } else if (downstreamPath.startsWith('/attendance')) {
      targetBase = this.attendanceUrl;
    } else if (downstreamPath.startsWith('/finance')) {
      targetBase = this.feesFinanceUrl;
    } else if (downstreamPath.startsWith('/exams')) {
      targetBase = this.examinationUrl;
    } else if (downstreamPath.startsWith('/communications')) {
      targetBase = this.communicationUrl;
    } else if (downstreamPath.startsWith('/notifications')) {
      targetBase = this.notificationUrl;
    } else if (downstreamPath.startsWith('/hr')) {
      targetBase = this.staffHrUrl;
    } else if (downstreamPath.startsWith('/transport')) {
      targetBase = this.transportUrl;
    } else if (downstreamPath.startsWith('/operations')) {
      targetBase = this.operationsUrl;
    } else if (downstreamPath.startsWith('/reports')) {
      targetBase = this.reportingUrl;
    } else if (downstreamPath.startsWith('/integrations')) {
      targetBase = this.integrationUrl;
    } else if (downstreamPath.startsWith('/documents')) {
      targetBase = this.documentUrl;
    }

    const targetUrl = `${targetBase}${downstreamPath}`;
    const hasBody = !['GET', 'HEAD'].includes(req.method.toUpperCase());

    const upstream = await fetch(targetUrl, {
      method: req.method,
      headers: forwardHeaders,
      body: hasBody ? JSON.stringify(req.body ?? {}) : undefined,
    });

    const buffer = Buffer.from(await upstream.arrayBuffer());
    res.status(upstream.status);
    res.setHeader('x-correlation-id', correlationId);
    res.setHeader('content-type', upstream.headers.get('content-type') ?? 'application/json');
    res.send(buffer);
  }
}
