import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PatientsService } from './patients.service.js';

describe('PatientsService professional scoping', () => {
  const prisma = {
    paciente: {
      findMany: vi.fn(),
      create: vi.fn(),
    },
  };
  const service = new PatientsService(prisma as never);

  beforeEach(() => vi.clearAllMocks());

  it('lists only active patients belonging to the authenticated professional', async () => {
    prisma.paciente.findMany.mockResolvedValue([]);

    await service.findAll('31');

    expect(prisma.paciente.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { profesionalId: 31n, activo: true },
      }),
    );
  });

  it('sets the patient owner from the authenticated professional ID', async () => {
    prisma.paciente.create.mockResolvedValue({
      id: 101n,
      nombre: 'Sol',
      apellido: 'Paz',
      dni: null,
      fechaNacimiento: null,
      sexo: null,
      email: null,
      telefono: null,
      direccion: null,
      observaciones: null,
      activo: true,
    });

    await service.create({
      name: 'Sol',
      surname: 'Paz',
    }, '31');

    expect(prisma.paciente.create.mock.calls[0][0].data.profesionalId).toBe(31n);
  });
});
