# Complete Development Roadmap (Deliverable 14)

| Phase | Name | Key Deliverables | Dependencies |
|---|---|---|---|
| **Phase 0** | **Complete Product Research & Blueprint** | 15 Deliverables in `docs/`, architecture & risk sign-off | None (Current) |
| **Phase 1** | **System Foundation** | Turborepo, `packages/*`, 4 Next.js app shells, `api-gateway`, `identity-service`, `tenant-school-service`, Postgres/Redis/RabbitMQ Docker, CI/CD | Phase 0 Approval |
| **Phase 2** | **Core Student Management** | School/Campus setup, Academic Years, Admissions (`admissions-student-service`), Student/Guardian profiles, Classes/Sections, Enrolments, `document-service` | Phase 1 |
| **Phase 3** | **Academics** | Subjects, Board configs, Curriculum, Teacher allocation, Timetable, Lesson plans, Homework & Assignments (`academic-service`) | Phase 2 |
| **Phase 4** | **Attendance** | Daily/Period student attendance, Staff attendance, Leaves, Corrections, Reports, RFID adapter (`attendance-service`) | Phase 2, Phase 3 |
| **Phase 5** | **Finance** | Fee structures, Installments, Concessions, Counter & Online payments (paise), Receipts, Refunds, Reconciliation (`fees-finance-service`, `integration-service`) | Phase 2 |
| **Phase 6** | **Examination** | Exam setup, Grading engines (CBSE/ICSE/GSEB), Marks entry, Approval workflow, Report cards (`examination-service`, `document-service`) | Phase 2, Phase 3 |
| **Phase 7** | **Teacher & Parent Experience** | Full `teacher-portal-web` & `family-portal-web` workflows, `communication-service`, `notification-service` (SMS/Email/Push/WhatsApp) | Phases 3–6 |
| **Phase 8** | **School Operations** | `staff-hr-service` (Payroll/HR), `transport-service` (Routes/GPS), `library-inventory-service` (Library, Inventory, Hostel, Gate/Visitors) | Phase 1, Phase 2, Phase 5 |
| **Phase 9** | **Platform & Advanced Features** | `platform-admin-web` SaaS Billing/Plans, `reporting-analytics-service` CQRS dashboards, APAAR/UDISE+/DigiLocker, AI assistance | Phases 1–8 |
| **Phase 10** | **Production Readiness** | Full regression, security & pen-testing, k6 load testing, backup/recovery drill, data migration tools, onboarding docs | Phase 9 |
