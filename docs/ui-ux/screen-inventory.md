# Frontend Screen Inventory (Deliverable 10)

## 1. `platform-admin-web` (Platform Super Admin)
- `/login`, `/mfa`
- `/dashboard` (MRR, active schools, API health, storage usage)
- `/tenants` (List, Provision New Tenant Wizard, Tenant Detail, Campus Overview)
- `/plans` & `/billing` (Subscription plans, invoices, usage quotas)
- `/modules` (Per-tenant module feature flag toggles)
- `/audit-logs` & `/support` (Platform audit trail, audited support impersonation)

## 2. `school-erp-web` (School Owner, Principal, Admin, Admission, Accountant, HR, Ops)
- `/login`, `/forgot-password`, `/reset-password`, `/select-campus`
- `/dashboard` (Role-tailored KPIs: admissions, attendance %, fee collection, pending approvals)
- `/admissions` (Enquiries, Applications, Document Verification Queue, Bulk Import)
- `/students` (Directory, 360° Student Profile, Guardians, Promotions, Withdrawals & TC, Alumni)
- `/academics` (Academic Years, Board Config, Classes & Sections, Subjects, Curriculum, Teacher Allocation, Timetable Builder)
- `/attendance` (Daily Overview, Correction Approvals, Staff Attendance, Leave Approvals, Reports)
- `/examinations` (Exam Setup, Grading Scales, Marks Moderation, Result Approval Queue, Report Card Generator)
- `/fees` & `/finance` (Fee Structures, Installments, Concessions, Fee Collection Counter, Receipts, Refunds, Expenses, Reconciliation)
- `/staff` & `/hr` (Employee Directory, Salary Structures, Payroll Run, Payslips, Recruitment)
- `/transport` (Vehicles, Drivers, Routes & Stops, Student Allocation, Live GPS Map)
- `/library` & `/inventory` (Book Catalog, Issue/Return, Inventory Stock, Purchase Orders, Hostel, Visitor & Gate Security)
- `/communications` (Notices, Circulars, Calendar & Events, Delivery Logs)
- `/reports` & `/settings` (Analytics Dashboards, Async Exports, School/Campus Settings, Roles & Permissions)

## 3. `teacher-portal-web` (Teacher & Class Teacher)
- `/login`
- `/dashboard` (Today's classes, pending attendance, pending homework reviews)
- `/attendance` (Quick Daily Attendance, Period-wise Attendance, Class Leave Approvals)
- `/timetable` & `/lesson-plans`
- `/homework` (Create Homework/Assignment, Grade Submissions, Learning Materials)
- `/examinations` (Subject Marks Entry, Co-scholastic Grades, Class Teacher Result Review)
- `/messages` & `/notices` (Parent-Teacher Messaging, School Circulars)

## 4. `family-portal-web` (Parent & Student)
- `/login` (OTP / Password + Child Switcher for multi-child parents)
- `/dashboard` (Today's timetable, attendance summary, upcoming exams, fee dues alert)
- `/attendance` (Calendar view, Apply Leave)
- `/academics` (Timetable, Homework & Submissions, Learning Materials)
- `/results` (Exam Schedules, Published Report Cards PDF)
- `/fees` (Pending Installments, Online Payment Checkout, Receipt Downloads)
- `/transport` (Assigned Route, Stop Timings, Live Bus Tracking)
- `/notices` & `/messages` (Circulars, Calendar, Teacher Chat)
