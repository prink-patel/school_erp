# Event Envelope & Schema Standards

## Standard Event Envelope (`packages/event-contracts`)
```json
{
  "eventId": "01941234-5678-7abc-def0-1234567890ab",
  "eventType": "student.created.v1",
  "occurredAt": "2026-12-12T06:30:00.000Z",
  "producer": "admissions-student-service",
  "correlationId": "01941234-0000-7000-0000-000000000001",
  "causationId": "01941234-0000-7000-0000-000000000000",
  "tenantId": "uuid",
  "schoolId": "uuid",
  "campusId": "uuid",
  "payload": {}
}
```

## Versioning & Compatibility Rules
- Additive optional fields are backward-compatible within the same `.v1` event.
- Breaking payload changes require a new event version (`.v2`) published alongside `.v1` during migration windows.
