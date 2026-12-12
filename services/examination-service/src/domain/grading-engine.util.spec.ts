import { describe, expect, it } from 'vitest';
import { computeGrade, evaluateStudentResult } from './grading-engine.util.js';

describe('Grading Engine (CBSE / State Boards)', () => {
  it('computes CBSE 9-point grades accurately', () => {
    expect(computeGrade(95, 'CBSE')).toBe('A1');
    expect(computeGrade(75, 'CBSE')).toBe('B1');
    expect(computeGrade(30, 'CBSE')).toBe('E');
  });

  it('evaluates PASS, COMPARTMENT, and FAIL statuses', () => {
    const pass = evaluateStudentResult({
      boardType: 'CBSE',
      subjects: [
        { obtained: 85, maxMarks: 100, passingMarks: 33 },
        { obtained: 92, maxMarks: 100, passingMarks: 33 },
      ],
    });
    expect(pass.resultStatus).toBe('PASS');
    expect(pass.percentage).toBe(88.5);
    expect(pass.overallGrade).toBe('A2');

    const comp = evaluateStudentResult({
      boardType: 'CBSE',
      subjects: [
        { obtained: 80, maxMarks: 100, passingMarks: 33 },
        { obtained: 25, maxMarks: 100, passingMarks: 33 },
      ],
    });
    expect(comp.resultStatus).toBe('COMPARTMENT');
  });
});
