import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiClientError, ShivvilonApiClient } from './index.js';

describe('ShivvilonApiClient', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('attaches Authorization and x-tenant-id headers and returns parsed JSON', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ ok: true }), { status: 200 }),
    );
    vi.stubGlobal('fetch', fetchMock);

    const client = new ShivvilonApiClient({
      baseUrl: 'http://localhost:4000/api/v1',
      getAccessToken: () => 'tok-123',
      getTenantId: () => 'tenant-1',
    });

    const res = await client.get<{ ok: boolean }>('/schools');
    expect(res.ok).toBe(true);

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    const headers = init.headers as Headers;
    expect(headers.get('authorization')).toBe('Bearer tok-123');
    expect(headers.get('x-tenant-id')).toBe('tenant-1');
  });

  it('throws ApiClientError on non-2xx responses', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({ error: { code: 'TENANT_ACCESS_DENIED', message: 'Forbidden' } }),
          { status: 403 },
        ),
      ),
    );

    const client = new ShivvilonApiClient({ baseUrl: 'http://localhost:4000/api/v1' });
    await expect(client.get('/schools')).rejects.toMatchObject({
      name: 'ApiClientError',
      status: 403,
      code: 'TENANT_ACCESS_DENIED',
      message: 'Forbidden',
    } satisfies Partial<ApiClientError>);
  });
});
