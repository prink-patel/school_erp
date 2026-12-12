import { describe, expect, it } from 'vitest';
import { verifyTenantMembership } from './tenant-guard.util.js';

describe('verifyTenantMembership', () => {
  it('denies access when user spoofs a foreign tenantId', () => {
    const result = verifyTenantMembership(
      [{ tenantId: 'tenant-a', role: 'PRINCIPAL' }],
      'tenant-b',
    );
    expect(result.allowed).toBe(false);
    expect(result.reason).toBe('TENANT_ACCESS_DENIED');
  });

  it('allows access when user holds membership in requested tenantId', () => {
    const result = verifyTenantMembership(
      [{ tenantId: 'tenant-a', role: 'ACCOUNTANT' }],
      'tenant-a',
    );
    expect(result.allowed).toBe(true);
    expect(result.roles).toEqual(['ACCOUNTANT']);
  });

  it('allows PLATFORM_SUPER_ADMIN across tenants', () => {
    const result = verifyTenantMembership(
      [{ tenantId: 'platform', role: 'PLATFORM_SUPER_ADMIN' }],
      'tenant-b',
    );
    expect(result.allowed).toBe(true);
    expect(result.roles).toEqual(['PLATFORM_SUPER_ADMIN']);
  });
});
