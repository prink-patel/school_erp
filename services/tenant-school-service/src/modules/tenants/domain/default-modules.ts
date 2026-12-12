export const CORE_MODULE_CODES = [
  'ADMISSIONS',
  'STUDENTS',
  'ACADEMICS',
  'ATTENDANCE',
  'EXAMINATIONS',
  'FEES_FINANCE',
  'COMMUNICATION',
] as const;

export const OPTIONAL_MODULE_CODES = [
  'STAFF_HR',
  'TRANSPORT',
  'LIBRARY',
  'INVENTORY',
  'HOSTEL',
  'VISITOR_GATE',
  'ANALYTICS',
] as const;

export function buildDefaultModuleFlags(planCode: string): Array<{ moduleCode: string; isEnabled: boolean }> {
  const enableOptional = planCode === 'ENTERPRISE' || planCode === 'PRO';
  return [
    ...CORE_MODULE_CODES.map((moduleCode) => ({ moduleCode, isEnabled: true })),
    ...OPTIONAL_MODULE_CODES.map((moduleCode) => ({ moduleCode, isEnabled: enableOptional })),
  ];
}
