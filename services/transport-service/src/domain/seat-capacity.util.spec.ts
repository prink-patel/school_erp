import { describe, expect, it } from 'vitest';
import { hasAvailableSeat } from './seat-capacity.util.js';

describe('hasAvailableSeat', () => {
  it('checks vehicle capacity against active allocations', () => {
    expect(hasAvailableSeat(40, 39)).toBe(true);
    expect(hasAvailableSeat(40, 40)).toBe(false);
  });
});
