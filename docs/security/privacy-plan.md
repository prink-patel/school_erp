# Student Privacy & DPDP Act Compliance Plan (Deliverable 12 — Part 3)

1. **Applicable Law:** Designed for India's Digital Personal Data Protection (DPDP) Act & Rules, treating student data as children's personal data requiring verifiable parental/guardian consent.
2. **Data Minimization:** Collect only data necessary for educational/regulatory operations. **Aadhaar numbers are NOT stored.** Facial recognition is **never mandatory** for attendance.
3. **Verifiable Guardian Consent:** Explicit consent captured during admission/portal onboarding and stored in `identity_db.consent_records` with timestamp, purpose, and withdrawal workflow.
4. **Authorized Government Integrations:** APAAR, UDISE+, and DigiLocker integrations operate strictly through authorized, audited flows in `integration-service` with explicit school & parent authorization.
5. **Retention & Erasure:** Configurable retention schedules per document type; financial ledgers and statutory TC/academic records preserved per legal mandates while non-essential PII is anonymized upon retention expiry.
6. **Audit & Breach Response:** Immutable security audit logs for all PII exports, support impersonations, and permission changes; documented incident response & notification workflow.
