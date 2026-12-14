export function getSchoolErpNav(activeHref: string) {
  const items = [
    { label: 'Dashboard', href: '/dashboard' },
    { label: 'Schools & Campuses', href: '/schools' },
    { label: 'Academics & Classes', href: '/academics' },
    { label: 'Lectures & Log', href: '/lectures' },
    { label: 'Admissions', href: '/admissions' },
    { label: 'Students & Progress', href: '/students' },
    { label: 'Attendance & Leaves', href: '/attendance' },
    { label: 'Fees & Finance', href: '/finance' },
    { label: 'Examinations', href: '/examinations' },
    { label: 'Task Board (Jira)', href: '/tasks' },
    { label: 'HR & Payroll', href: '/hr' },
    { label: 'Transport & Library', href: '/operations' },
    { label: 'Dynamic Parameters', href: '/parameters' },
  ];
  return items.map((item) => ({ ...item, active: item.href === activeHref }));
}
