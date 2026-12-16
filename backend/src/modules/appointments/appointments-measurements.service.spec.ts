import { describe, expect, it, vi } from 'vitest';
import { AppointmentsService } from './appointments.service.js';
import type { UpdateAppointmentDto } from './dto/update-appointment.dto.js';

function createHarness() {
  const consultation = { id: 8n };
  const appointment = {
    id: 3n,
    profesionalId: 31n,
    pacienteId: 4n,
    fechaHoraInicio: new Date('2026-12-16T12:00:00.000Z'),
    fechaHoraFin: new Date('2026-12-16T12:45:00.000Z'),
    estado: 'pendiente',
    motivo: 'Control',
    observaciones: null,
    consulta: consultation,
  };
  const transaction = {
    agenda: {
      findFirst: vi.fn().mockResolvedValue(appointment),
      update: vi.fn().mockResolvedValue({ id: appointment.id }),
      findUniqueOrThrow: vi.fn().mockResolvedValue({
        ...appointment,
        estado: 'atendido',
        paciente: { nombre: 'Ana', apellido: 'Pérez' },
        consulta: consultation,
      }),
    },
    consulta: {
      update: vi.fn().mockResolvedValue(consultation),
      create: vi.fn(),
    },
    medicion: {
      findFirst: vi.fn().mockResolvedValue(null),
      create: vi.fn().mockResolvedValue({ id: 12n }),
      update: vi.fn(),
    },
  };
  const prisma = {
    agenda: { findMany: vi.fn() },
    $transaction: vi.fn(
      async (callback: (client: never) => Promise<unknown>) =>
        callback(transaction as never),
    ),
  };

  return {
    service: new AppointmentsService(prisma as never),
    transaction,
  };
}

describe('AppointmentsService attendance measurements', () => {
  it('stores the optional measurements and calculates BMI linked to the consultation', async () => {
    const { service, transaction } = createHarness();
    const input: UpdateAppointmentDto = {
      status: 'attended',
      weightKg: 70,
      heightCm: 175,
      waistCm: 83,
    };

    await service.update('3', input, '31');

    expect(transaction.medicion.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        pacienteId: 4n,
        profesionalId: 31n,
        consultaId: 8n,
        peso: 70,
        altura: 175,
        imc: 70 / (1.75 ** 2),
        circunferenciaCintura: 83,
        observaciones: null,
      }),
    });
  });

  it('records “No se midió” when all measurements are left blank', async () => {
    const { service, transaction } = createHarness();

    await service.update('3', { status: 'attended' }, '31');

    expect(transaction.medicion.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        peso: null,
        altura: null,
        imc: null,
        circunferenciaCintura: null,
        observaciones: 'No se midió',
      }),
    });
  });
});
