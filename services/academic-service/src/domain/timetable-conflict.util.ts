export interface SlotConflictInput {
  teacherUserId: string;
  sectionId: string;
  dayOfWeek: number;
  periodNumber: number;
}

export function detectTimetableConflict(
  existingSlots: SlotConflictInput[],
  candidate: SlotConflictInput,
): 'TEACHER_CONFLICT' | 'SECTION_CONFLICT' | null {
  for (const slot of existingSlots) {
    if (slot.dayOfWeek !== candidate.dayOfWeek || slot.periodNumber !== candidate.periodNumber) {
      continue;
    }
    if (slot.sectionId === candidate.sectionId) {
      return 'SECTION_CONFLICT';
    }
    if (slot.teacherUserId === candidate.teacherUserId) {
      return 'TEACHER_CONFLICT';
    }
  }
  return null;
}
