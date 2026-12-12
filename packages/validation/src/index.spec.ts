import { describe, expect, it } from 'vitest';
import { createTenantSchema, indianPhoneSchema, paiseAmountSchema } from './index.js';

describe('Shared validation schemas', () => {
  it('validates Indian mobile numbers', () => {
    expect(indianPhoneSchema.safeParse('9876543210').success).toBe(true);
    expect(indianPhoneSchema.safeParse('+919876543210').success).toBe(true);
    expect(indianPhoneSchema.safeParse('1234567890').success).toBe(false);
  });

  it('enforces integer non-negative paise', () => {
    expect(paiseAmountSchema.safeParse(50000).success).toBe(true);
    expect(paiseAmountSchema.safeParse(50.5).success).toBe(false);
    expect(paiseAmountSchema.safeParse(-100).success).toBe(false);
  });

  it('validates tenant creation payload', () => {
    const valid = createTenantSchema.safeParse({
      name: 'Shivvilon International School',
      slug: 'shivvilon-intl',
      ownerEmail: 'owner@shivvilon.edu.in',
      ownerName: 'Rajesh Patel',
      ownerPhone: '9876543210',
    });
    expect(valid.success).toBe(true);
  });
});
