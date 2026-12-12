import { createHmac } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { verifyRazorpaySignature } from './razorpay-signature.util.js';

describe('verifyRazorpaySignature', () => {
  it('accepts valid HMAC-SHA256 Razorpay webhook signature', () => {
    const rawBody = JSON.stringify({ event: 'payment.captured', payload: { amount: 150000 } });
    const secret = 'rzp_test_secret';
    const signature = createHmac('sha256', secret).update(rawBody).digest('hex');

    expect(verifyRazorpaySignature({ rawBody, signature, webhookSecret: secret })).toBe(true);
  });

  it('rejects tampered payloads or wrong signatures', () => {
    expect(
      verifyRazorpaySignature({
        rawBody: '{"amount":150000}',
        signature: '00'.repeat(32),
        webhookSecret: 'rzp_test_secret',
      }),
    ).toBe(false);
  });
});
