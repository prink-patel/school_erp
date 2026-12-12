# Functional Requirements Specification — Shivvilon School ERP

## FR-01: Multi-Tenancy & School Configuration
- **FR-01.1:** A SaaS account (Organization/Trust) can own one or more Schools; each School can have one or more Campuses.
- **FR-01.2:** Every school configures its active Board(s) (CBSE, ICSE, GSEB, State Board), Academic Year(s), grading rules, and enabled SaaS modules.
- **FR-01.3:** Historical academic years are preserved read-only once closed; promotions create new academic-year enrollments without overwriting past records.

## FR-02: Admissions & Student Lifecycle
- **FR-02.1:** Enquiry capture (walk-in, web form, referral) with follow-up status tracking.
- **FR-02.2:** Application submission, configurable fee payment, document upload & verification workflow.
- **FR-02.3:** Approval generates a unique Admission Number, Student Profile, Guardian link(s), and triggers `StudentCreated` event for Academic Enrollment, Document ID generation, and Parent Notification.
- **FR-02.4:** Bulk/individual student promotion, detention, withdrawal, and Transfer Certificate (TC) generation with serial tracking.

## FR-03: Academics & Timetable
- **FR-03.1:** Define Classes (e.g., Nursery to Grade 12), Sections, Subjects (core, elective, practical, co-scholastic), and Curriculum/Syllabus units.
- **FR-03.2:** Allocate Teachers to Class-Sections and Subjects; designate Class Teachers.
- **FR-03.3:** Timetable builder with conflict detection (teacher double-booking, room collision).
- **FR-03.4:** Lesson plans, homework, assignments, and learning material distribution to Family Portal.

## FR-04: Attendance & Leave
- **FR-04.1:** Daily and period-wise student attendance (Present, Absent, Late, Half-Day, Excused) with bulk marking and edit-window locking.
- **FR-04.2:** Attendance correction requests require reason + Principal/Admin approval and leave an immutable audit entry.
- **FR-04.3:** Optional RFID/biometric device webhook ingestion via `integration-service`; facial recognition is never mandatory.
- **FR-04.4:** Student and Staff leave application and approval workflows.

## FR-05: Examinations & Results
- **FR-05.1:** Configurable exam types (Unit Test, Term, Half-Yearly, Annual, Practical, Internal) and board-specific grading scales (e.g., CBSE 9-point, ICSE percentage/grades, GSEB).
- **FR-05.2:** Marks entry by subject teacher with validation against max/passing marks and lock states.
- **FR-05.3:** Multi-stage result approval (Class Teacher review -> Principal approval -> Published). Published results are immutable; corrections require formal re-evaluation/amendment records.
- **FR-05.4:** PDF Report Card & Holistic Progress Card generation.

## FR-06: Fees & Finance
- **FR-06.1:** All monetary amounts stored and computed in integer paise (`BigInt` / `INTEGER`).
- **FR-06.2:** Fee heads, class/category-wise fee structures, installment schedules, late-fee rules, concessions, and scholarships.
- **FR-06.3:** Fee collection (Cash, Cheque, UPI, Card, Online Payment Gateway via `integration-service` with webhook signature verification & idempotency).
- **FR-06.4:** Immutable ledger entries, sequential receipt generation, controlled refund workflow, expense tracking, and bank/gateway reconciliation.

## FR-07: Staff & HR
- **FR-07.1:** Employee profiles, qualifications, documents, role assignments.
- **FR-07.2:** Salary structures (earnings, deductions, PF/PT/TDS), monthly payroll calculation, approval, payslip PDF generation.

## FR-08: Operations (Transport, Library, Inventory, Hostel, Security)
- **FR-08.1:** Transport routes, stops, vehicles, drivers, student route allocation, optional GPS telemetry adapter.
- **FR-08.2:** Library book catalog, barcode/ISBN, issue/return, overdue fine calculation (integrated with Finance).
- **FR-08.3:** Inventory items, stock in/out, purchase requests/orders; Hostel rooms/beds/allocation; Visitor & Gate pickup OTP/QR verification.

## FR-09: Communication & Notifications
- **FR-09.1:** Targeted notices/circulars (school-wide, campus, class, section, individual), school calendar, parent-teacher messaging.
- **FR-09.2:** Multi-channel delivery (SMS, Email, Push, WhatsApp Business) with template management, delivery status tracking, and retry/DLQ handling.

## FR-10: SaaS Platform & Reporting
- **FR-10.1:** Super Admin tenant provisioning, subscription plans, invoicing, module toggles, usage quotas, and audited support access.
- **FR-10.2:** Cross-domain analytics dashboards and async export jobs (CSV/PDF/XLSX).
