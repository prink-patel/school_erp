import { randomUUID } from 'node:crypto';

export interface EventEnvelope<TType extends string, TPayload> {
  eventId: string;
  eventType: TType;
  occurredAt: string;
  producer: string;
  correlationId: string;
  causationId?: string;
  tenantId: string;
  schoolId?: string;
  campusId?: string;
  payload: TPayload;
}

export interface TenantProvisionedPayload {
  tenantId: string;
  slug: string;
  name: string;
  ownerEmail: string;
  ownerName: string;
  ownerPhone: string;
}

export type TenantProvisionedEvent = EventEnvelope<
  'tenant.provisioned.v1',
  TenantProvisionedPayload
>;

export interface StudentCreatedPayload {
  studentId: string;
  admissionNumber: string;
  fullName: string;
  academicYearId: string;
  classId: string;
  sectionId?: string;
  primaryGuardianPhone: string;
  primaryGuardianEmail?: string;
}

export type StudentCreatedEvent = EventEnvelope<
  'student.created.v1',
  StudentCreatedPayload
>;

export function createEventEnvelope<TType extends string, TPayload>(params: {
  eventType: TType;
  producer: string;
  correlationId: string;
  causationId?: string;
  tenantId: string;
  schoolId?: string;
  campusId?: string;
  payload: TPayload;
}): EventEnvelope<TType, TPayload> {
  return {
    eventId: randomUUID(),
    eventType: params.eventType,
    occurredAt: new Date().toISOString(),
    producer: params.producer,
    correlationId: params.correlationId,
    causationId: params.causationId,
    tenantId: params.tenantId,
    schoolId: params.schoolId,
    campusId: params.campusId,
    payload: params.payload,
  };
}
