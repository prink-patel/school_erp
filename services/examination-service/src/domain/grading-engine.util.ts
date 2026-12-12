import type { BoardType } from '@shivvilon/shared-types';

export function computeGrade(percentage: number, boardType: BoardType = 'CBSE'): string {
  if (boardType === 'CBSE') {
    if (percentage >= 91) return 'A1';
    if (percentage >= 81) return 'A2';
    if (percentage >= 71) return 'B1';
    if (percentage >= 61) return 'B2';
    if (percentage >= 51) return 'C1';
    if (percentage >= 41) return 'C2';
    if (percentage >= 33) return 'D';
    return 'E';
  }
  if (percentage >= 90) return 'A+';
  if (percentage >= 80) return 'A';
  if (percentage >= 70) return 'B+';
  if (percentage >= 60) return 'B';
  if (percentage >= 50) return 'C';
  if (percentage >= 35) return 'D';
  return 'F';
}

export function evaluateStudentResult(params: {
  boardType: BoardType;
  subjects: Array<{ obtained: number; maxMarks: number; passingMarks: number }>;
}) {
  let totalObtained = 0;
  let totalMax = 0;
  let failedCount = 0;

  for (const s of params.subjects) {
    totalObtained += s.obtained;
    totalMax += s.maxMarks;
    if (s.obtained < s.passingMarks) {
      failedCount += 1;
    }
  }

  const percentage =
    totalMax === 0 ? 0 : Math.round((totalObtained / totalMax) * 10000) / 100;
  const overallGrade = computeGrade(percentage, params.boardType);
  const resultStatus =
    failedCount === 0 ? 'PASS' : failedCount === 1 ? 'COMPARTMENT' : 'FAIL';

  return { totalObtained, totalMax, percentage, overallGrade, resultStatus } as const;
}
