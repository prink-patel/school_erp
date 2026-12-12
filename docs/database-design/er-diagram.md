# Database ER Architecture (Deliverable 9)

*Note: Each bounded context below lives in its own isolated PostgreSQL database. Cross-context references use UUIDs (`student_id`, `tenant_id`, etc.) without cross-database foreign keys.*

```mermaid
erDiagram
    %% Identity DB
    USER ||--o{ SESSION : has
    USER ||--o{ USER_ROLE_ASSIGNMENT : holds
    ROLE ||--o{ ROLE_PERMISSION : grants
    ROLE ||--o{ USER_ROLE_ASSIGNMENT : assigned

    %% Tenant & School DB
    TENANT ||--o{ SCHOOL : owns
    SCHOOL ||--o{ CAMPUS : has
    TENANT ||--o{ SUBSCRIPTION : subscribes

    %% Admissions & Student DB
    ENQUIRY ||--o| APPLICATION : converts_to
    APPLICATION ||--o| STUDENT : approved_as
    STUDENT ||--o{ STUDENT_GUARDIAN : linked_to
    GUARDIAN ||--o{ STUDENT_GUARDIAN : parents
    STUDENT ||--o{ TRANSFER_CERTIFICATE : issued

    %% Academic DB
    ACADEMIC_YEAR ||--o{ CLASS_GRADE : contains
    CLASS_GRADE ||--o{ SECTION : divides_into
    SECTION ||--o{ STUDENT_ENROLLMENT : enrolls
    SUBJECT ||--o{ TIMETABLE_SLOT : scheduled_in
    SECTION ||--o{ TIMETABLE_SLOT : has

    %% Attendance DB
    ATTENDANCE_SESSION ||--o{ ATTENDANCE_RECORD : records

    %% Examination DB
    EXAM ||--o{ EXAM_SUBJECT : includes
    EXAM_SUBJECT ||--o{ MARK_ENTRY : stores
    EXAM ||--o{ RESULT_SUMMARY : publishes

    %% Finance DB
    FEE_STRUCTURE ||--o{ FEE_INSTALLMENT : splits_into
    STUDENT_FEE_LEDGER ||--o{ PAYMENT_ALLOCATION : settled_by
    PAYMENT ||--o{ PAYMENT_ALLOCATION : allocates
    PAYMENT ||--o| RECEIPT : generates
    PAYMENT ||--o{ REFUND : reversed_by
```
