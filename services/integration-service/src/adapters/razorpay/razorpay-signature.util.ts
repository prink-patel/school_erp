import { createHmac, timingSafeEqual } from 'node:crypto';

export function verifyRazorpaySignature(params: {
  rawBody: string;
  signature: string;
  webhookSecret?: string;
}): boolean {
  const secret = params.webhookSecret ?? process.env.RAZORPAY_WEBHOOK_SECRET ?? '';
  if (!secret || !params.signature) {
    return false;
  }
  const expected = createHmac('sha256', secret).update(params.rawBody).digest('hex');
  const a = Buffer.from(expected, 'hex');
  const b = Buffer.from(params.signature, 'hex');
  if (a.length !== b.length) {
    return false;
  }
  return timingSafeEqual(a, b);
}
