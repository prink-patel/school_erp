import { createHmac, timingSafeEqual } from 'node:crypto';
import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import { dirname, normalize, resolve } from 'node:path';

export interface StorageAdapter {
  putObject(key: string, data: Buffer): Promise<void>;
  getObject(key: string): Promise<Buffer>;
  deleteObject(key: string): Promise<void>;
}

/**
 * Contabo Local Persistent Storage Adapter.
 * Stores tenant-scoped files on mounted local disk (/var/lib/shivvilon/storage or ./data/storage)
 * with strict path-traversal prevention.
 */
export class LocalStorageAdapter implements StorageAdapter {
  private readonly rootDir: string;

  constructor(rootDir = process.env.LOCAL_STORAGE_ROOT ?? './data/storage') {
    this.rootDir = resolve(rootDir);
  }

  resolveSafePath(key: string): string {
    const cleanKey = normalize(key).replace(/^(\.\.(\/|\\|$))+/, '');
    const targetPath = resolve(this.rootDir, cleanKey);
    if (!targetPath.startsWith(this.rootDir)) {
      throw new Error('INVALID_STORAGE_KEY_PATH_TRAVERSAL');
    }
    return targetPath;
  }

  async putObject(key: string, data: Buffer): Promise<void> {
    const fullPath = this.resolveSafePath(key);
    await mkdir(dirname(fullPath), { recursive: true });
    await writeFile(fullPath, data);
  }

  async getObject(key: string): Promise<Buffer> {
    const fullPath = this.resolveSafePath(key);
    return readFile(fullPath);
  }

  async deleteObject(key: string): Promise<void> {
    const fullPath = this.resolveSafePath(key);
    await unlink(fullPath);
  }
}

export function signDownloadToken(params: {
  documentId: string;
  tenantId: string;
  expiresAtEpochSec: number;
  secret?: string;
}): string {
  const secret =
    params.secret ?? process.env.DOCUMENT_SIGNING_SECRET ?? 'dev-document-signing-secret';
  const payload = `${params.documentId}:${params.tenantId}:${params.expiresAtEpochSec}`;
  return createHmac('sha256', secret).update(payload).digest('hex');
}

export function verifyDownloadToken(params: {
  documentId: string;
  tenantId: string;
  expiresAtEpochSec: number;
  signature: string;
  secret?: string;
}): boolean {
  if (Math.floor(Date.now() / 1000) > params.expiresAtEpochSec) {
    return false;
  }
  const expected = signDownloadToken(params);
  const a = Buffer.from(expected, 'hex');
  const b = Buffer.from(params.signature, 'hex');
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}
