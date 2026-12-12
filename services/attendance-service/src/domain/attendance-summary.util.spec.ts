import { describe, expect, it } from 'vitest';
import { summarizeAttendance } from './attendance-summary.util.js';

describe('summarizeAttendance', () => {
  it('computes attendance counts and percentage accurately', () => {
    const summary = summarizeAttendance(['PRESENT', 'PRESENT', 'LATE', 'ABSENT']);
    expect(summary.total).toBe(4);
    expect(summary.present).toBe(2);
    expect(summary.late).toBe(1);
    expect(summary.absent).toBe(1);
    expect(summary.percentage).toBe(75);
  });

  it('returns 0 percentage for empty list', () => {
    expect(summarizeAttendance([]).percentage).toBe(0);
  });
});
