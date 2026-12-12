import { describe, expect, it } from 'vitest';
import {
  LocalStorageAdapter,
  signDownloadToken,
  verifyDownloadToken,
} from './local-storage.adapter.js';

describe('LocalStorageAdapter & Signed Tokens', () => {
  it('prevents path traversal outside rootDir', () => {
    const adapter = new LocalStorageAdapter('/tmp/shivvilon-test-storage');
    const safe = adapter.resolveSafePath('tenants/t1/students/doc.pdf');
    expect(safe).toContain('tenants');
    expect(() => adapter.resolveSafePath('/etc/passwd')).toThrow(
      'INVALID_STORAGE_KEY_PATH_TRAVERSAL',
    );
    // Normalized relative escape must stay inside rootDir
    const escaped = adapter.resolveSafePath('../../etc/passwd');
    expect(escaped.startsWith(adapter.resolveSafePath('.'))).toBe(true);
  });

  it('signs and verifies short-lived download tokens', () => {
    const exp = Math.floor(Date.now() / 1000) + 300;
    const sig = signDownloadToken({
      documentId: 'doc-1',
      tenantId: 'tenant-1',
      expiresAtEpochSec: exp,
      secret: 'test-secret',
    });

    expect(
      verifyDownloadToken({
        documentId: 'doc-1',
        tenantId: 'tenant-1',
        expiresAtEpochSec: exp,
        signature: sig,
        secret: 'test-secret',
      }),
    ).toBe(true);

    expect(
      verifyDownloadToken({
        documentId: 'doc-1',
        tenantId: 'tenant-2',
        expiresAtEpochSec: exp,
        signature: sig,
        secret: 'test-secret',
      }),
    ).toBe(false);
  });
});
