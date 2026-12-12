export function calculateOverdueFinePaise(
  dueDate: Date,
  returnedDate: Date,
  dailyFinePaise = 500, // ₹5/day default
): number {
  const diffMs = returnedDate.getTime() - dueDate.getTime();
  if (diffMs <= 0) return 0;
  const overdueDays = Math.ceil(diffMs / (24 * 60 * 60 * 1000));
  return overdueDays * dailyFinePaise;
}
