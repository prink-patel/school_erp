import { describe, expect, it } from 'vitest';
import { toCsv } from './csv-export.util.js';

describe('toCsv', () => {
  it('escapes commas and quotes cleanly', () => {
    const csv = toCsv(['Month', 'School', 'Paise'], [['2026-12', 'Shivvilon, Main', 150000]]);
    expect(csv).toBe('Month,School,Paise\n2026-12,"Shivvilon, Main",150000');
  });
});
