export class ApiClientError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = 'ApiClientError';
  }
}

export interface ApiClientConfig {
  baseUrl: string;
  getAccessToken?: () => string | null | undefined;
  getTenantId?: () => string | null | undefined;
}

export class ShivvilonApiClient {
  constructor(private readonly config: ApiClientConfig) {}

  async request<T>(
    path: string,
    options: RequestInit & { tenantId?: string; accessToken?: string } = {},
  ): Promise<T> {
    const token = options.accessToken ?? this.config.getAccessToken?.();
    const tenantId = options.tenantId ?? this.config.getTenantId?.();

    const headers = new Headers(options.headers);
    if (!headers.has('content-type') && options.body) {
      headers.set('content-type', 'application/json');
    }
    if (token) {
      headers.set('authorization', `Bearer ${token}`);
    }
    if (tenantId) {
      headers.set('x-tenant-id', tenantId);
    }

    const response = await fetch(`${this.config.baseUrl}${path}`, {
      ...options,
      headers,
    });

    const text = await response.text();
    const parsed = text ? (JSON.parse(text) as Record<string, unknown>) : {};

    if (!response.ok) {
      const errorObj = (parsed.error as Record<string, unknown> | undefined) ?? parsed;
      throw new ApiClientError(
        response.status,
        String(errorObj.code ?? 'HTTP_ERROR'),
        String(errorObj.message ?? response.statusText),
        errorObj.details,
      );
    }

    return parsed as T;
  }

  get<T>(path: string, options?: RequestInit & { tenantId?: string; accessToken?: string }) {
    return this.request<T>(path, { ...options, method: 'GET' });
  }

  post<T>(
    path: string,
    body: unknown,
    options?: RequestInit & { tenantId?: string; accessToken?: string },
  ) {
    return this.request<T>(path, {
      ...options,
      method: 'POST',
      body: JSON.stringify(body),
    });
  }

  patch<T>(
    path: string,
    body: unknown,
    options?: RequestInit & { tenantId?: string; accessToken?: string },
  ) {
    return this.request<T>(path, {
      ...options,
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  }

  delete<T>(
    path: string,
    options?: RequestInit & { tenantId?: string; accessToken?: string },
  ) {
    return this.request<T>(path, { ...options, method: 'DELETE' });
  }
}
