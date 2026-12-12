# Navigation & Business Workflow Diagrams (Deliverables 10 & 11)

## 1. School ERP Shell Navigation Structure
```text
Topbar: [School/Campus Switcher] [Global Search (Cmd+K)] [Academic Year Selector] [Notifications] [User Profile]
Sidebar (Role-Filtered):
 ├── Dashboard
 ├── Admissions & Students
 ├── Academics & Timetable
 ├── Attendance & Leaves
 ├── Examinations & Results
 ├── Fees & Finance
 ├── Staff & HR
 ├── Operations (Transport, Library, Inventory, Hostel, Gate)
 ├── Communications
 ├── Reports & Analytics
 └── Settings & Security
```

## 2. Core Business Workflows (Deliverable 11)

### Workflow A: Student Admission to Enrollment
```mermaid
flowchart LR
    A["Enquiry Captured"] --> B["Application Submitted"]
    B --> C["Document Verification"]
    C -->|Rejected| D["Request Re-upload / Reject"]
    C -->|Verified| E["Admission Fee Paid"]
    E --> F["Admission Approved"]
    F --> G["Student & Guardian Created"]
    G --> H["Class-Section Enrolled & Fee Plan Assigned"]
```

### Workflow B: Fee Collection & Reconciliation
```mermaid
flowchart LR
    A["Student Fee Ledger Generated"] --> B{"Payment Mode"}
    B -->|Counter Cash/Cheque/UPI| C["Accountant Records Payment"]
    B -->|Online Portal| D["Gateway Checkout -> Webhook Verified"]
    C --> E["Ledger Updated (Paise) + Sequential Receipt"]
    D --> E
    E --> F["Parent Notification + Tally/Bank Reconciliation"]
```

### Workflow C: Examination & Result Publishing
```mermaid
flowchart LR
    A["Exam & Grading Scale Configured"] --> B["Teachers Enter Marks"]
    B --> C["Marks Locked"]
    C --> D["Class Teacher Review"]
    D --> E["Principal Approval"]
    E --> F["Results Published (Immutable) + Report Cards"]
```
