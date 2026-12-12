# Complete Product Requirements Document (PRD) — Shivvilon School ERP

**Company:** Shivvilon Solutions  
**Status:** Phase 0 — Pending Approval  

---

## 1. Executive Summary

Shivvilon School ERP is a commercial, multi-tenant SaaS platform designed to manage the complete school lifecycle—from admission enquiry to graduation and alumni records. It supports multiple schools under one SaaS account, multiple campuses per school, and configurable Indian educational boards (CBSE, ICSE, GSEB, and other State Boards) across Pre-Primary, Primary, Secondary, and Higher-Secondary levels.

## 2. User Personas & Portals

| Portal | Target Users | Primary Focus |
|---|---|---|
| `platform-admin-web` | Platform Super Admin | Tenant onboarding, subscriptions, billing, module activation, usage monitoring, support |
| `school-erp-web` | School Owner, Principal, Administrator, Admission Officer, Accountant, HR Manager, Librarian, Transport Manager, Security Staff | Full institutional operations, governance, finance, HR, admissions, academics, reports |
| `teacher-portal-web` | Teacher, Class Teacher | Daily/period attendance, timetable, homework, assignments, lesson plans, marks entry, parent messages |
| `family-portal-web` | Parent, Student | Attendance, timetable, homework, report cards, fee payments, receipts, transport tracking, notices |

## 3. Core Business Capabilities (10 Domains, 100+ Features)

1. **Administration & Admissions:** School/campus setup, enquiries, applications, document verification, student registration, profiles, guardians, promotion, withdrawal, transfer certificates (TC), alumni.
2. **Academics:** Academic years, board configuration, classes, sections, subjects, curriculum, teacher allocation, lesson planning, timetable, homework, assignments, learning materials.
3. **Attendance:** Daily attendance, period-wise attendance, staff attendance, leave management, late arrivals, corrections with audit trail, reports, optional RFID/biometric device adapters (no mandatory facial recognition).
4. **Examinations:** Exam setup, marks entry, configurable grading engines (CBSE/ICSE/GSEB/custom), practical & internal assessments, holistic progress cards, result approval workflow, report cards, immutable academic history.
5. **Fees & Finance:** Fee types, fee structures, installments, concessions, scholarships, late fees, offline/online fee collection, receipts, refunds, outstanding reports, expense records, financial reports, reconciliation (all in integer paise).
6. **Staff & HR:** Employee directory, staff attendance, leave, salary structures, payroll runs, payslips, recruitment, HR reports.
7. **Operations:** Transport (vehicles, drivers, routes, stops, GPS adapter), Library (catalog, issue/return, fines), Inventory & Purchase, Hostel, Visitor management, Gate & pickup security.
8. **Communication:** Notices, circulars, SMS, Email, Push (FCM/APNs), approved WhatsApp Business integration, parent-teacher messaging, school calendar, events.
9. **Management & Analytics:** Role-based dashboards, student/attendance/academic/fee/HR/operational analytics, exportable reports (PDF/CSV/XLSX), audit history.
10. **SaaS Platform:** Super Admin, tenant management, subscription plans, SaaS billing, per-tenant module feature flags, usage metering, support/impersonation with audit.

## 4. Non-Functional Requirements

- **Multi-Tenancy:** Strict server-verified `tenantId` + `campusId` isolation across API Gateway, services, caches, and databases.
- **Security & Privacy:** Argon2id password hashing, JWT + refresh rotation, MFA for privileged roles, RBAC + scope-based permissions, DPDP Act compliance, consent tracking, minimal Aadhaar policy (never stored unnecessarily), authorized-only APAAR/UDISE+/DigiLocker adapters.
- **Scalability:** Horizontally scalable stateless NestJS microservices, Redis caching/rate-limiting, BullMQ background workers, RabbitMQ event bus with Transactional Outbox.
- **Observability:** Structured JSON logs with correlation IDs, OpenTelemetry tracing, Prometheus/Grafana metrics, health/readiness probes.
- **UI/UX:** Next.js App Router, Tailwind CSS, unified `@shivvilon/ui` design system, WCAG 2.1 AA accessibility, responsive mobile-first portals.
