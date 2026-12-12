import { describe, expect, it } from 'vitest';
import { computeLedgerBalance } from './fee-ledger.util.js';

describe('computeLedgerBalance (integer paise)', () => {
  it('computes net payable, outstanding, and PARTIAL status', () => {
    const res = computeLedgerBalance({
      grossPaise: 500000, // ₹5,000
      concessionPaise: 50000, // ₹500
      lateFeePaise: 10000, // ₹100
      paidPaise: 200000, // ₹2,000
    });
    expect(res.netPayablePaise).toBe(460000);
    expect(res.outstandingPaise).toBe(260000);
    expect(res.status).toBe('PARTIAL');
  });

  it('marks ledger PAID when paidPaise covers netPayablePaise', () => {
    const res = computeLedgerBalance({
      grossPaise: 100000,
      concessionPaise: 0,
      lateFeePaise: 0,
      paidPaise: 100000,
    });
    expect(res.outstandingPaise).toBe(0);
    expect(res.status).toBe('PAID');
  });
});
