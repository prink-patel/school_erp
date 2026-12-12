export function validateAcademicYearRange(startDate: Date, endDate: Date): boolean {
  return endDate.getTime() > startDate.getTime();
}
