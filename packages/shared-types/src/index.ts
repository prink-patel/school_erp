/**
 * Core tenant, user, pagination, and integer paise money primitives
 * shared across all Shivvilon School ERP microservices and Next.js portals.
 */

export type UserRole =
  | 'PLATFORM_SUPER_ADMIN'
  | 'SCHOOL_OWNER'
  | 'PRINCIPAL'
  | 'ADMINISTRATOR'
  | 'ADMISSION_OFFICER'
  | 'ACCOUNTANT'
  | 'HR_MANAGER'
  | 'TEACHER'
  | 'CLASS_TEACHER'
  | 'LIBRARIAN'
  | 'TRANSPORT_MANAGER'
  | 'SECURITY_STAFF'
  | 'PARENT'
  | 'STUDENT';

export type BoardType = 'CBSE' | 'ICSE' | 'GSEB' | 'STATE_BOARD' | 'IB' | 'CAMBRIDGE';

export interface TenantContext {
  tenantId: string;
  schoolId?: string;
  campusId?: string;
  userId: string;
  roles: UserRole[];
  correlationId: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
  meta: {
    correlationId: string;
    timestamp: string;
    pagination?: PaginationMeta;
  };
}

export interface ApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown[];
    correlationId: string;
  };
}

/**
 * Integer paise currency helper (1 INR = 100 paise).
 * Eliminates floating-point rounding errors in fee, refund, and payroll math.
 */
export function rupeesToPaise(rupees: number): number {
  if (!Number.isFinite(rupees)) {
    throw new Error('Invalid rupee amount');
  }
  return Math.round(rupees * 100);
}

export function formatPaiseToINR(paise: number): string {
  if (!Number.isInteger(paise)) {
    throw new Error('Paise value must be an integer');
  }
  const rupees = paise / 100;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(rupees);
}

export * from './formula.js';
