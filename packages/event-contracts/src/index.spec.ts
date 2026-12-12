import { describe, expect, it } from 'vitest';
import { createEventEnvelope } from './index.js';

describe('Event envelope factory', () => {
  it('creates a versioned event envelope with UUID and ISO timestamp', () => {
    const evt = createEventEnvelope({
      eventType: 'tenant.provisioned.v1',
      producer: 'tenant-school-service',
      correlationId: 'corr-123',
      tenantId: 'tenant-1',
      payload: {
        tenantId: 'tenant-1',
        slug: 'demo-school',
        name: 'Demo School',
        ownerEmail: 'owner@demo.in',
        ownerName: 'Owner',
        ownerPhone: '9876543210',
      },
    });

    expect(evt.eventId).toMatch(/^[0-9a-f-]{36}$/i);
    expect(evt.eventType).toBe('tenant.provisioned.v1');
    expect(evt.tenantId).toBe('tenant-1');
    expect(Number.isNaN(Date.parse(evt.occurredAt))).toBe(false);
  });
});
