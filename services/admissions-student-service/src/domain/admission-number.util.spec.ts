import { describe, expect, it } from 'vitest';
import { formatAdmissionNumber } from './admission-number.util.js';

describe('formatAdmissionNumber', () => {
  it('formats sequential admission numbers deterministically', () => {
    expect(formatAdmissionNumber('shs-01', 2026, 42)).toBe('SHS01-2026-00042');
  });
});
