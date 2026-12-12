# Microservices Design & Ownership (Deliverable 7)

Each microservice owns its domain, database schema, migrations, APIs, and events. **No service may directly query or mutate another service's database.**

| # | Service | Owned Database | Core Responsibilities | Non-Responsibilities |
|---|---|---|---|---|
| 1 | **api-gateway** | None (stateless + Redis) | Routing, JWT verification, tenant/campus membership check, rate limiting, correlation ID injection | Business logic, direct DB access |
| 2 | **identity-service** | `identity_db` | Users, credentials, Argon2id hashes, sessions, refresh tokens, MFA, RBAC roles/permissions, consent records | Student/Employee profiles, school settings |
| 3 | **tenant-school-service** | `tenant_school_db` | Organizations, schools, campuses, subscription plans, SaaS billing, module flags, school-level settings | User auth, student/academic records |
| 4 | **admissions-student-service** | `admissions_student_db` | Enquiries, applications, verification, student profiles, guardians, promotions, withdrawals, TC, alumni | Fee collection, attendance, marks |
| 5 | **academic-service** | `academic_db` | Academic years, board configs, classes, sections, subjects, curriculum, teacher allocation, timetable, homework, lesson plans | Exam grading, attendance records |
| 6 | **attendance-service** | `attendance_db` | Daily/period student attendance, staff attendance, leave requests, late arrivals, corrections + audit | Biometric hardware protocols (delegated to integration) |
| 7 | **examination-service** | `examination_db` | Exam setup, grading scales (CBSE/ICSE/GSEB), marks entry, practicals, result approval, report cards, academic history | Fee dues check (queries Finance API/event) |
| 8 | **fees-finance-service** | `fees_finance_db` | Fee types, structures, installments, concessions, scholarships, late fees, ledgers, payments (paise), receipts, refunds, expenses, reconciliation | Payment gateway SDK specifics (delegated to integration) |
| 9 | **staff-hr-service** | `staff_hr_db` | Employee profiles, salary structures, payroll runs, payslips, recruitment | Staff attendance (consumes Attendance summary) |
| 10 | **communication-service** | `communication_db` | Notices, circulars, parent-teacher threads, school calendar, events | Actual SMS/Email/Push/WhatsApp delivery |
| 11 | **notification-service** | `notification_db` | Notification templates, user preferences, dispatch orchestration, delivery status logs, retries | Provider API credentials (delegated to integration) |
| 12 | **transport-service** | `transport_db` | Vehicles, drivers, routes, stops, student route assignments, GPS telemetry log | Fee billing (emits assignment events to Finance) |
| 13 | **library-inventory-service** | `library_inventory_db` | Books, issue/return, fine triggers, inventory, purchase orders, hostel rooms/beds, visitor & gate logs | Payment collection (emits fine to Finance) |
| 14 | **document-service** | `document_db` | File metadata, signed URLs, virus-scan status, PDF generation jobs (TC, ID cards, report cards, receipts) | Domain approval logic |
| 15 | **reporting-analytics-service** | `reporting_analytics_db` | Denormalized read models (CQRS projections from events), cross-domain dashboards, scheduled/async exports | Transactional source-of-truth writes |
| 16 | **integration-service** | `integration_db` | Isolated adapters for Razorpay/PayU/Stripe, SMS, Email, WhatsApp, FCM/APNs, Maps/GPS, RFID, DigiLocker, APAAR, UDISE+, Tally; webhook verification | Core school business rules |

## Boundary & Coupling Safeguards
- **No Distributed Monolith:** Services cache essential reference IDs/names locally via RabbitMQ events (e.g., `academic-service` stores `studentId` + minimal enrollment projection from `StudentCreated`), so a temporary outage in `admissions-student-service` does not block attendance or timetable operations.
- **Boundary Review:** `library-inventory-service` groups Library, Inventory/Purchase, Hostel, and Gate/Visitor as "Campus Operations" to avoid over-fragmenting into 4 tiny services in Phase 1–8; any submodule can be extracted later if scale demands.
