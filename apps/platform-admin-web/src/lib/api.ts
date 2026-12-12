import { ShivvilonApiClient } from '@shivvilon/api-client';

const ACCESS_TOKEN_KEY = 'shivvilon_platform_access_token';
const USER_EMAIL_KEY = 'shivvilon_platform_user_email';

export function getStoredAccessToken(): string | null {
  if (typeof window === 'undefined') return null;
  return window.sessionStorage.getItem(ACCESS_TOKEN_KEY);
}

export function setPlatformSession(accessToken: string, email: string): void {
  window.sessionStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
  window.sessionStorage.setItem(USER_EMAIL_KEY, email);
}

export function clearPlatformSession(): void {
  window.sessionStorage.removeItem(ACCESS_TOKEN_KEY);
  window.sessionStorage.removeItem(USER_EMAIL_KEY);
}

export function getStoredUserEmail(): string | null {
  if (typeof window === 'undefined') return null;
  return window.sessionStorage.getItem(USER_EMAIL_KEY);
}

export const platformApi = new ShivvilonApiClient({
  baseUrl: process.env.NEXT_PUBLIC_API_GATEWAY_URL ?? 'http://localhost:4000/api/v1',
  getAccessToken: getStoredAccessToken,
});
