import { describe, expect, it } from 'vitest';
import { buildMsg91FlowPayload, normalizeIndianE164 } from './msg91.util.js';

describe('MSG91 adapter helpers', () => {
  it('normalizes 10-digit Indian numbers to 91XXXXXXXXXX', () => {
    expect(normalizeIndianE164('9876543210')).toBe('919876543210');
    expect(normalizeIndianE164('+91-9876543210')).toBe('919876543210');
  });

  it('builds MSG91 Flow API payload', () => {
    const payload = buildMsg91FlowPayload({
      templateId: 'tmpl_fee_receipt',
      phone: '9876543210',
      variables: { studentName: 'Aarav', amount: '₹1,500.00' },
    });
    expect(payload.template_id).toBe('tmpl_fee_receipt');
    expect(payload.recipients[0]?.mobiles).toBe('919876543210');
    expect(payload.recipients[0]?.studentName).toBe('Aarav');
  });
});
