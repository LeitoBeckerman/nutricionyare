import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service.js';

@Injectable()
export class AppointmentsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(professionalId: string) {
    const appointments = await this.prisma.agenda.findMany({
      where: {
        profesionalId: BigInt(professionalId),
        paciente: { profesionalId: BigInt(professionalId) },
      },
      orderBy: { fechaHoraInicio: 'asc' },
      include: {
        paciente: {
          select: { id: true, nombre: true, apellido: true },
        },
      },
    });

    return appointments.map((appointment) => ({
      id: appointment.id.toString(),
      patientId: appointment.pacienteId.toString(),
      patientName: `${appointment.paciente.nombre} ${appointment.paciente.apellido}`,
      startsAt: appointment.fechaHoraInicio.toISOString(),
      endsAt: appointment.fechaHoraFin.toISOString(),
      status: appointment.estado,
      reason: appointment.motivo,
      observations: appointment.observaciones,
    }));
  }
}
