# User Roles & Experience Matrix (Deliverable 3 — Part 1)

*Note: Full granular permission matrix (`resource:action` per role) is maintained in [permissions-matrix.md](file:///c:/Users/prink/Documents/project/school_erp/docs/security/permissions-matrix.md).*

## 1. Platform & School Roles (14 Distinct Personas)

| # | Role | Scope | Primary Portal | Key Responsibilities |
|---|---|---|---|---|
| 1 | **Platform Super Admin** | Global SaaS | `platform-admin-web` | Tenant provisioning, plans, billing, module toggles, platform health, audited support |
| 2 | **School Owner** | Organization / All Schools | `school-erp-web` | Multi-campus overview, financial summaries, strategic analytics, principal appointments |
| 3 | **Principal** | School / Campus | `school-erp-web` | Academic governance, result approval, staff oversight, attendance corrections, notices |
| 4 | **Administrator** | School / Campus | `school-erp-web` | Day-to-day school setup, academic years, classes, timetables, users, general operations |
| 5 | **Admission Officer** | School / Campus | `school-erp-web` | Enquiries, applications, document verification, student registration, TC issuance |
| 6 | **Accountant** | School / Campus | `school-erp-web` | Fee structures, fee collection, receipts, refunds, expenses, reconciliation, Tally export |
| 7 | **HR Manager** | School / Campus | `school-erp-web` | Employee records, staff attendance/leave, salary structures, payroll, recruitment |
| 8 | **Teacher** | Assigned Subjects/Classes | `teacher-portal-web` | Period attendance, lesson plans, homework/assignments, subject marks entry |
| 9 | **Class Teacher** | Assigned Class-Section | `teacher-portal-web` | All Teacher capabilities + daily attendance, class leave approvals, result review, parent messaging |
| 10 | **Librarian** | School / Campus | `school-erp-web` | Book catalog, issue/return, fine assessment, library inventory |
| 11 | **Transport Manager** | School / Campus | `school-erp-web` | Vehicles, drivers, routes, stops, student transport allocation, GPS monitoring |
| 12 | **Security Staff** | Campus Gate | `school-erp-web` | Visitor check-in/out, gate pass verification, student pickup verification |
| 13 | **Parent** | Linked Children | `family-portal-web` | View attendance, homework, timetable, report cards; pay fees; track bus; message teachers |
| 14 | **Student** | Own Profile | `family-portal-web` | View timetable, homework, learning materials, attendance, exam schedule, results |

## 2. Multi-Role & Multi-Campus Rules
- A single user account (identity) may hold multiple role assignments scoped to specific `tenantId` + `campusId` pairs (e.g., a Teacher at Campus A who is also a Parent of a child at Campus B).
- Context switching in the UI triggers a server-side token/session scope check; all API requests validate the active `tenantId`, `campusId`, and `role` permissions on the backend.
