export type AttendanceStatus = 'PRESENT' | 'ABSENT' | 'LATE' | 'HALF_DAY' | 'EXCUSED';

export function summarizeAttendance(statuses: AttendanceStatus[]) {
  const counts = {
    total: statuses.length,
    present: 0,
    absent: 0,
    late: 0,
    halfDay: 0,
    excused: 0,
  };
  for (const s of statuses) {
    if (s === 'PRESENT') counts.present += 1;
    else if (s === 'ABSENT') counts.absent += 1;
    else if (s === 'LATE') counts.late += 1;
    else if (s === 'HALF_DAY') counts.halfDay += 1;
    else if (s === 'EXCUSED') counts.excused += 1;
  }
  const attended = counts.present + counts.late + counts.halfDay * 0.5;
  const percentage = counts.total === 0 ? 0 : Math.round((attended / counts.total) * 10000) / 100;
  return { ...counts, percentage };
}
