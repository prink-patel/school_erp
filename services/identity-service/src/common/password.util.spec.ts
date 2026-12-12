import { describe, expect, it } from 'vitest';
import { hashPassword, verifyPassword } from './password.util.js';

describe('password.util', () => {
  it('hashes and verifies a valid password', async () => {
    const hash = await hashPassword('StrongPass@123');
    expect(hash).toContain(':');
    await expect(verifyPassword('StrongPass@123', hash)).resolves.toBe(true);
    await expect(verifyPassword('WrongPass@123', hash)).resolves.toBe(false);
  });

  it('returns false for malformed hashes', async () => {
    await expect(verifyPassword('StrongPass@123', 'invalidhash')).resolves.toBe(false);
  });
});
