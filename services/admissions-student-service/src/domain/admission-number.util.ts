export function formatAdmissionNumber(schoolCode: string, year: number, sequence: number): string {
  const cleanCode = schoolCode.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6) || 'SCH';
  const paddedSeq = String(sequence).padStart(5, '0');
  return `${cleanCode}-${year}-${paddedSeq}`;
}
