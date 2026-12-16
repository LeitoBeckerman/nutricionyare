import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppointmentsService } from './appointments.service.js';

describe('AppointmentsService professional scoping', () => {
  const prisma = { agenda: { findMany: vi.fn() } };
  const service = new AppointmentsService(prisma as never);

  beforeEach(() => vi.clearAllMocks());

  it('filters agenda rows and linked patients to the authenticated professional', async () => {
    prisma.agenda.findMany.mockResolvedValue([]);

    await service.findAll('31');

    expect(prisma.agenda.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          profesionalId: 31n,
          paciente: { profesionalId: 31n },
        },
      }),
    );
  });
});
