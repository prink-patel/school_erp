import { describe, expect, it } from 'vitest';
import { TokenService } from './token.service.js';

describe('TokenService', () => {
  const service = new TokenService();

  it('signs and verifies access tokens with tenant memberships', () => {
    const token = service.signAccessToken({
      sub: 'user-1',
      email: 'principal@school.in',
      memberships: [{ tenantId: 'tenant-1', role: 'PRINCIPAL' }],
    });
    const decoded = service.verifyAccessToken(token);
    expect(decoded.sub).toBe('user-1');
    expect(decoded.memberships[0]?.role).toBe('PRINCIPAL');
  });

  it('signs, verifies, and hashes refresh tokens', () => {
    const token = service.signRefreshToken({
      sub: 'user-1',
      sessionId: 'sess-1',
      type: 'refresh',
    });
    const decoded = service.verifyRefreshToken(token);
    expect(decoded.sessionId).toBe('sess-1');
    expect(service.hashToken(token)).toHaveLength(64);
  });
});
