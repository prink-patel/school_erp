import { describe, expect, it } from 'vitest';
import { buildDefaultModuleFlags, CORE_MODULE_CODES } from './default-modules.js';

describe('buildDefaultModuleFlags', () => {
  it('enables core modules and disables optional modules on STARTER plan', () => {
    const flags = buildDefaultModuleFlags('STARTER');
    const coreEnabled = flags.filter((f) =>
      (CORE_MODULE_CODES as readonly string[]).includes(f.moduleCode),
    );
    expect(coreEnabled.every((f) => f.isEnabled)).toBe(true);
    const transport = flags.find((f) => f.moduleCode === 'TRANSPORT');
    expect(transport?.isEnabled).toBe(false);
  });

  it('enables all modules on ENTERPRISE plan', () => {
    const flags = buildDefaultModuleFlags('ENTERPRISE');
    expect(flags.every((f) => f.isEnabled)).toBe(true);
  });
});
