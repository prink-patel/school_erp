# Service Communication & Event Architecture (Deliverable 8)

## 1. Communication Patterns

- **Synchronous (REST over HTTP/JSON):** Used strictly for client-facing queries/commands via `api-gateway` and rare immediate-consistency lookups (e.g., verifying active fee eligibility or fetching signed document URLs) with strict timeouts (2–5s), circuit breakers, and retries on idempotent GETs.
- **Asynchronous (RabbitMQ Topic Exchange `shivvilon.events`):** Used for all cross-domain side effects, projections, notifications, and multi-step workflows.

## 2. Admission -> Enrollment -> Notification Workflow

```mermaid
sequenceDiagram
    autonumber
    participant Officer as Admission Officer (UI)
    participant GW as API Gateway
    participant ADM as admissions-student-service
    participant OUT as Outbox Table (admissions_student_db)
    participant RMQ as RabbitMQ (shivvilon.events)
    participant ACA as academic-service
    participant DOC as document-service
    participant FIN as fees-finance-service
    participant NOT as notification-service

    Officer->>GW: POST /v1/admissions/{id}/approve
    GW->>ADM: Forward with tenantId, userId, correlationId
    ADM->>ADM: Tx: Create Student + Guardian + Mark Approved
    ADM->>OUT: Tx: Insert StudentCreated.v1 event
    ADM-->>Officer: 200 OK (Student Created)

    OUT-->>RMQ: Outbox Relay publishes StudentCreated.v1
    par Parallel Idempotent Consumers
        RMQ->>ACA: StudentCreated.v1 -> Create Academic Enrollment
        RMQ->>DOC: StudentCreated.v1 -> Generate Student ID Card Job
        RMQ->>FIN: StudentCreated.v1 -> Assign Default Class Fee Plan
        RMQ->>NOT: StudentCreated.v1 -> Send Welcome Email/SMS to Guardian
    end
```

## 3. Mandatory Messaging Guarantees
1. **Transactional Outbox Pattern:** Every service writes domain state + outbox event in the same PostgreSQL transaction. A background relay publishes to RabbitMQ and marks `published_at`.
2. **Idempotent Consumers:** Every consumer stores `(event_id, consumer_name)` in a `processed_events` table inside its own DB transaction before applying changes.
3. **Versioned Contracts:** Event names include major version (e.g., `student.created.v1`, `payment.captured.v1`) defined in `packages/event-contracts`.
4. **Retries & Dead-Letter Queues (DLQ):** Transient failures retry with exponential backoff (e.g., 5s, 30s, 5m); poisoned messages route to `<queue>.dlq` with alerts.
5. **Correlation & Causation IDs:** Every HTTP request and RabbitMQ message carries `x-correlation-id` and `x-causation-id` for end-to-end tracing.
