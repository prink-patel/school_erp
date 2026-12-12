import { describe, expect, it } from 'vitest';
import { validateAcademicYearRange } from './academic-year.util.js';

describe('validateAcademicYearRange', () => {
  it('validates that endDate is after startDate', () => {
    expect(
      validateAcademicYearRange(new Date('2026-04-01'), new Date('2027-03-31')),
    ).toBe(true);
    expect(
      validateAcademicYearRange(new Date('2027-04-01'), new Date('2026-03-31')),
    ).toBe(false);
  });
});
