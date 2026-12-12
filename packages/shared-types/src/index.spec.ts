import { describe, expect, it } from 'vitest';
import { formatPaiseToINR, rupeesToPaise } from './index.js';

describe('MoneyPaise helpers', () => {
  it('converts rupees to exact integer paise', () => {
    expect(rupeesToPaise(19.99)).toBe(1999);
    expect(rupeesToPaise(1500)).toBe(150000);
    expect(rupeesToPaise(0)).toBe(0);
  });

  it('rejects non-finite rupee values', () => {
    expect(() => rupeesToPaise(Number.NaN)).toThrow('Invalid rupee amount');
  });

  it('formats integer paise to INR currency string', () => {
    expect(formatPaiseToINR(150000)).toBe('₹1,500.00');
  });

  it('rejects fractional paise values', () => {
    expect(() => formatPaiseToINR(10.5)).toThrow('Paise value must be an integer');
  });
});
