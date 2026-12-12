import { describe, expect, it } from 'vitest';
import { calculateOverdueFinePaise } from './library-fine.util.js';

describe('calculateOverdueFinePaise', () => {
  it('returns 0 when returned on or before dueDate', () => {
    const due = new Date('2026-12-10T00:00:00Z');
    expect(calculateOverdueFinePaise(due, due)).toBe(0);
  });

  it('computes overdue fine in integer paise', () => {
    const due = new Date('2026-12-10T00:00:00Z');
    const returned = new Date('2026-12-13T00:00:00Z');
    expect(calculateOverdueFinePaise(due, returned, 500)).toBe(1500);
  });
});
