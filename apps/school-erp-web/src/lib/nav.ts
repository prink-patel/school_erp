export function getSchoolErpNav(activeHref: string) {
  const items = [
    { label: 'Dashboard', href: '/dashboard' },
    { label: 'Schools & Campuses', href: '/schools' },
    { label: 'Users & Credentials', href: '/users' },
    { label: 'Academics & Timetable', href: '/academics' },
    { label: 'Admissions', href: '/admissions' },
    { label: 'Students & Progress', href: '/students' },
    { label: 'Attendance & Leaves', href: '/attendance' },
    { label: 'Fees & Finance', href: '/finance' },
    { label: 'Examinations', href: '/examinations' },
    { label: 'Tasks & Monitoring', href: '/tasks' },
    { label: 'HR & Operations', href: '/operations' },
  ];
  return items.map((item) => ({ ...item, active: item.href === activeHref }));
}
