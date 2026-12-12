# Role-Based Permissions Matrix (Deliverable 3 — Part 2)

Legend: **F** = Full (Create/Read/Update/Delete/Approve), **C/R/U** = Create/Read/Update, **R** = Read Only, **S** = Scoped (Own Class / Own Child / Self), **—** = No Access.

| Module / Capability | Super Admin | Owner | Principal | Admin | Admission | Accountant | HR Mgr | Class Teacher | Teacher | Librarian | Transport | Security | Parent | Student |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| SaaS Tenants & Billing | F | — | — | — | — | — | — | — | — | — | — | — | — | — |
| School & Campus Setup | R | F | U | F | — | — | — | — | — | — | — | — | — | — |
| Admissions & Enquiries | — | R | F | F | F | R | — | — | — | — | — | — | — | — |
| Student Profiles & TC | — | R | F | F | F | R | — | S (R) | S (R) | R | R | — | S (R) | S (R) |
| Academics & Timetable | — | R | F | F | — | — | — | S | S | — | — | — | S (R) | S (R) |
| Homework & Materials | — | R | R | R | — | — | — | S (F) | S (F) | — | — | — | S (R) | S (R) |
| Student Attendance | — | R | F | F | — | — | — | S (F) | S (C/R) | — | — | — | S (R) | S (R) |
| Exams & Marks Entry | — | R | F | U | — | — | — | S (F) | S (C/R/U) | — | — | — | S (R) | S (R) |
| Result Approval/Publish | — | R | F | — | — | — | — | S (Review) | — | — | — | — | — | — |
| Fees & Finance | — | R | R | R | — | F | — | — | — | — | — | — | S (Pay/R) | — |
| Staff & Payroll (HR) | — | R | R | U | — | R (Summary) | F | S (Self) | S (Self) | S (Self) | S (Self) | S (Self) | — | — |
| Transport & GPS | — | R | R | F | — | R | — | — | — | — | F | — | S (R) | S (R) |
| Library & Inventory | — | R | R | F | — | R | — | R | R | F | — | — | S (R) | S (R) |
| Visitor & Gate Security | — | R | R | F | — | — | — | — | — | — | — | F | — | — |
| Notices & Messaging | — | F | F | F | C/R | C/R | C/R | S (C/R) | S (C/R) | — | — | — | S (C/R) | S (R) |
| Analytics & Reports | Platform | F | F | F | S | S | S | S | S | S | S | — | — | — |
