# Domain Event Catalog

All asynchronous events are published to RabbitMQ exchange `shivvilon.events` (topic) using the Transactional Outbox pattern.

| Event Name | Producer Service | Primary Consumers | Purpose |
|---|---|---|---|
| `tenant.provisioned.v1` | `tenant-school-service` | `identity-service`, `notification-service` | Bootstrap default roles & send owner welcome email |
| `student.created.v1` | `admissions-student-service` | `academic-service`, `fees-finance-service`, `document-service`, `notification-service`, `reporting-analytics-service` | Create enrollment, assign fee plan, generate ID card, notify parent |
| `student.promoted.v1` | `admissions-student-service` | `academic-service`, `fees-finance-service`, `reporting-analytics-service` | Move student to next academic year class/section & fee plan |
| `student.withdrawn.v1` | `admissions-student-service` | `academic-service`, `transport-service`, `library-inventory-service` | Deactivate enrollments, release bus seat, check library dues |
| `attendance.marked.v1` | `attendance-service` | `notification-service`, `reporting-analytics-service` | Alert parents on absence/late arrival; update analytics |
| `exam.published.v1` | `examination-service` | `document-service`, `notification-service`, `reporting-analytics-service` | Generate report cards, notify parents/students, update analytics |
| `payment.captured.v1` | `fees-finance-service` | `document-service`, `notification-service`, `reporting-analytics-service`, `integration-service` | Generate receipt PDF, send SMS/Email receipt, sync Tally |
| `payroll.approved.v1` | `staff-hr-service` | `document-service`, `notification-service`, `fees-finance-service` | Generate payslips, notify staff, record expense |
| `notice.published.v1` | `communication-service` | `notification-service` | Fan-out SMS/Email/Push/WhatsApp to target audience |
