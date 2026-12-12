import { describe, expect, it } from 'vitest';
import { detectTimetableConflict } from './timetable-conflict.util.js';

describe('detectTimetableConflict', () => {
  const existing = [
    { teacherUserId: 'teacher-1', sectionId: 'sec-1a', dayOfWeek: 1, periodNumber: 2 },
  ];

  it('detects teacher double-booking in the same period', () => {
    expect(
      detectTimetableConflict(existing, {
        teacherUserId: 'teacher-1',
        sectionId: 'sec-2a',
        dayOfWeek: 1,
        periodNumber: 2,
      }),
    ).toBe('TEACHER_CONFLICT');
  });

  it('detects section double-booking in the same period', () => {
    expect(
      detectTimetableConflict(existing, {
        teacherUserId: 'teacher-2',
        sectionId: 'sec-1a',
        dayOfWeek: 1,
        periodNumber: 2,
      }),
    ).toBe('SECTION_CONFLICT');
  });

  it('returns null when no conflict exists', () => {
    expect(
      detectTimetableConflict(existing, {
        teacherUserId: 'teacher-1',
        sectionId: 'sec-2a',
        dayOfWeek: 1,
        periodNumber: 3,
      }),
    ).toBeNull();
  });
});
