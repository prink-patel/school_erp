import { describe, expect, it } from 'vitest';
import { computeNetSalaryPaise } from './payroll.util.js';

describe('computeNetSalaryPaise', () => {
  it('computes gross and net salary in exact integer paise', () => {
    const res = computeNetSalaryPaise({
      basicPaise: 3000000,
      hraPaise: 1200000,
      allowancesPaise: 500000,
      deductionsPaise: 200000,
    });
    expect(res.grossPaise).toBe(4700000);
    expect(res.netPaise).toBe(4500000);
  });
});
