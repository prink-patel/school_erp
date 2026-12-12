import type { UserRole } from '@shivvilon/shared-types';

export interface GatewayMembership {
  tenantId: string;
  schoolId?: string | null;
  campusId?: string | null;
  role: UserRole;
}

export interface VerifiedTenantAccess {
  allowed: boolean;
  reason?: string;
  roles: UserRole[];
}

/**
 * Verifies that a user's JWT memberships permit access to the requested tenantId.
 * Prevents client-side x-tenant-id header spoofing.
 */
export function verifyTenantMembership(
  memberships: GatewayMembership[],
  requestedTenantId?: string,
): VerifiedTenantAccess {
  const isSuperAdmin = memberships.some((m) => m.role === 'PLATFORM_SUPER_ADMIN');
  if (isSuperAdmin) {
    return { allowed: true, roles: ['PLATFORM_SUPER_ADMIN'] };
  }

  if (!requestedTenantId) {
    return {
      allowed: false,
      reason: 'MISSING_TENANT_HEADER',
      roles: [],
    };
  }

  const matchingRoles = memberships
    .filter((m) => m.tenantId === requestedTenantId)
    .map((m) => m.role);

  if (matchingRoles.length === 0) {
    return {
      allowed: false,
      reason: 'TENANT_ACCESS_DENIED',
      roles: [],
    };
  }

  return { allowed: true, roles: matchingRoles };
}
