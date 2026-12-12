import { ShivvilonApiClient } from '@shivvilon/api-client';

const ACCESS_TOKEN_KEY = 'shivvilon_erp_access_token';
const TENANT_ID_KEY = 'shivvilon_erp_tenant_id';
const USER_EMAIL_KEY = 'shivvilon_erp_user_email';

export function getStoredAccessToken(): string | null {
  if (typeof window === 'undefined') return null;
  return window.sessionStorage.getItem(ACCESS_TOKEN_KEY);
}

export function getStoredTenantId(): string | null {
  if (typeof window === 'undefined') return null;
  return window.sessionStorage.getItem(TENANT_ID_KEY);
}

export function getStoredUserEmail(): string | null {
  if (typeof window === 'undefined') return null;
  return window.sessionStorage.getItem(USER_EMAIL_KEY);
}

export function setSchoolErpSession(params: {
  accessToken: string;
  tenantId: string;
  email: string;
}): void {
  window.sessionStorage.setItem(ACCESS_TOKEN_KEY, params.accessToken);
  window.sessionStorage.setItem(TENANT_ID_KEY, params.tenantId);
  window.sessionStorage.setItem(USER_EMAIL_KEY, params.email);
}

export function clearSchoolErpSession(): void {
  window.sessionStorage.removeItem(ACCESS_TOKEN_KEY);
  window.sessionStorage.removeItem(TENANT_ID_KEY);
  window.sessionStorage.removeItem(USER_EMAIL_KEY);
}

export const schoolErpApi = new ShivvilonApiClient({
  baseUrl: process.env.NEXT_PUBLIC_API_GATEWAY_URL ?? 'http://localhost:4000/api/v1',
  getAccessToken: getStoredAccessToken,
  getTenantId: getStoredTenantId,
});
