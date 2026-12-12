# API Endpoint Reference (Core Domains — Phase 1–6 Blueprint)

| Domain / Service | Base Path (via Gateway) | Key Endpoints |
|---|---|---|
| **Identity** | `/api/v1/auth` & `/api/v1/users` | `POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout`, `POST /auth/mfa/verify`, `GET /auth/me`, `GET/POST /users`, `PUT /users/:id/roles` |
| **Tenant & School** | `/api/v1/tenants` & `/api/v1/schools` | `GET/POST /tenants`, `GET/POST /schools`, `GET/POST /schools/:id/campuses`, `PUT /tenants/:id/modules` |
| **Admissions & Students** | `/api/v1/admissions` & `/api/v1/students` | `GET/POST /admissions/enquiries`, `GET/POST /admissions/applications`, `POST /admissions/applications/:id/approve`, `GET/PATCH /students/:id`, `POST /students/:id/promote`, `POST /students/:id/tc` |
| **Academics** | `/api/v1/academics` | `GET/POST /academics/years`, `GET/POST /academics/classes`, `GET/POST /academics/sections`, `GET/POST /academics/subjects`, `GET/POST /academics/timetables`, `GET/POST /academics/homework` |
| **Attendance** | `/api/v1/attendance` | `POST /attendance/student/bulk`, `GET /attendance/student`, `POST /attendance/staff`, `GET/POST /attendance/leaves`, `POST /attendance/corrections` |
| **Examinations** | `/api/v1/exams` | `GET/POST /exams`, `POST /exams/:id/marks/bulk`, `POST /exams/:id/approve`, `POST /exams/:id/publish`, `GET /exams/:id/report-card/:studentId` |
| **Fees & Finance** | `/api/v1/finance` | `GET/POST /finance/fee-structures`, `GET /finance/students/:id/ledger`, `POST /finance/payments/collect`, `POST /finance/payments/online/init`, `POST /finance/refunds`, `GET /finance/receipts/:id` |
