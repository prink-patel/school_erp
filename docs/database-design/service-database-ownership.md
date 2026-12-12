# Service Database Ownership Plan (MongoDB + Prisma)

Every stateful microservice owns a dedicated logical MongoDB database on the Contabo MongoDB Replica Set (`rs0`), with a dedicated MongoDB user scoped exclusively to that database, an independent `prisma/schema.prisma`, and independent index/seed scripts. Every service DB also includes `outbox_events` and `processed_events` collections for reliable RabbitMQ messaging.

| Service | MongoDB Database | Core Collections |
|---|---|---|
| `identity-service` | `identity_db` | `users`, `sessions`, `mfa_devices`, `roles`, `permissions`, `role_permissions`, `user_role_assignments`, `consent_records`, `security_audit_logs` |
| `tenant-school-service` | `tenant_school_db` | `tenants`, `schools`, `campuses`, `plans`, `subscriptions`, `invoices`, `tenant_module_flags`, `school_settings` |
| `admissions-student-service` | `admissions_student_db` | `enquiries`, `applications`, `application_documents`, `students`, `guardians`, `student_guardians`, `transfer_certificates`, `alumni_records` |
| `academic-service` | `academic_db` | `academic_years`, `board_configs`, `classes`, `sections`, `subjects`, `curriculum_units`, `teacher_allocations`, `student_enrollments`, `timetables`, `lesson_plans`, `homework`, `homework_submissions` |
| `attendance-service` | `attendance_db` | `attendance_sessions`, `student_attendance_records`, `staff_attendance_records`, `leave_requests`, `attendance_corrections` |
| `examination-service` | `examination_db` | `grading_scales`, `exams`, `exam_subjects`, `mark_entries`, `result_approvals`, `published_results`, `report_cards` |
| `fees-finance-service` | `fees_finance_db` | `fee_types`, `fee_structures`, `fee_installments`, `concessions`, `student_ledgers`, `payments`, `payment_allocations`, `receipts`, `refunds`, `expenses` |
| `staff-hr-service` | `staff_hr_db` | `employees`, `salary_structures`, `payroll_runs`, `payslips`, `job_postings`, `job_applications` |
| `communication-service` | `communication_db` | `notices`, `circulars`, `message_threads`, `messages`, `calendar_events` |
| `notification-service` | `notification_db` | `notification_templates`, `notification_preferences`, `notification_jobs`, `delivery_logs` |
| `transport-service` | `transport_db` | `vehicles`, `drivers`, `routes`, `route_stops`, `student_transport_allocations`, `gps_telemetry_logs` |
| `library-inventory-service` | `library_inventory_db` | `books`, `book_issues`, `inventory_items`, `stock_movements`, `purchase_orders`, `hostels`, `hostel_rooms`, `hostel_allocations`, `visitor_logs`, `gate_passes` |
| `document-service` | `document_db` | `documents`, `document_templates`, `generation_jobs` |
| `reporting-analytics-service` | `reporting_analytics_db` | `daily_attendance_stats`, `fee_collection_stats`, `admission_funnel_stats`, `export_jobs` |
| `integration-service` | `integration_db` | `integration_configs`, `webhook_logs`, `external_sync_jobs`, `idempotency_keys` |
