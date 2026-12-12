import { describe, expect, it, vi } from 'vitest';
import { CommunicationService } from './communication.service.js';

describe('CommunicationService', () => {
  it('publishes a notice and writes notice.published.v1 to outbox_events in a transaction', async () => {
    const noticeCreate = vi.fn().mockResolvedValue({
      id: 'notice-1',
      title: 'Holiday Tomorrow',
      targetScope: 'SCHOOL',
      targetId: null,
    });
    const outboxCreate = vi.fn().mockResolvedValue({ id: 'evt-1' });
    const mockPrisma = {
      $transaction: vi.fn(async (cb: (tx: unknown) => Promise<unknown>) =>
        cb({
          notice: { create: noticeCreate },
          outboxEvent: { create: outboxCreate },
        }),
      ),
    };

    const service = new CommunicationService(mockPrisma as never);
    const result = await service.publishNotice({
      tenantId: 'tenant-1',
      schoolId: 'school-1',
      title: 'Holiday Tomorrow',
      body: 'School closed for festival.',
      publishedBy: 'principal-1',
      correlationId: 'corr-1',
    });

    expect(result.id).toBe('notice-1');
    expect(outboxCreate).toHaveBeenCalledTimes(1);
    const outboxArg = outboxCreate.mock.calls[0]?.[0] as { data: { eventType: string } };
    expect(outboxArg.data.eventType).toBe('notice.published.v1');
  });
});
