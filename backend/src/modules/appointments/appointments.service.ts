import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service.js';
import { CreateAppointmentDto } from './dto/create-appointment.dto.js';
import { UpdateAppointmentDto } from './dto/update-appointment.dto.js';

const appointmentStates = {
  reserved: 'pendiente',
  attended: 'atendido',
  cancelled: 'cancelado',
  absent: 'ausente',
} as const;

const responseStates: Record<string, keyof typeof appointmentStates> = {
  pendiente: 'reserved',
  confirmado: 'reserved',
  atendido: 'attended',
  cancelado: 'cancelled',
  ausente: 'absent',
};

@Injectable()
export class AppointmentsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(professionalId: string) {
    const appointments = await this.prisma.agenda.findMany({
      where: {
        profesionalId: this.professionalId(professionalId),
        paciente: { profesionalId: this.professionalId(professionalId) },
      },
      orderBy: { fechaHoraInicio: 'asc' },
      include: {
        paciente: {
          select: { id: true, nombre: true, apellido: true },
        },
        consulta: { select: { id: true } },
      },
    });

    return appointments.map((appointment) => this.toResponse(appointment));
  }

  async create(dto: CreateAppointmentDto, professionalId: string) {
    const ownerId = this.professionalId(professionalId);
    const patientId = this.parseId(dto.patientId, 'paciente');
    const startsAt = this.parseDate(dto.startsAt);
    const endsAt = new Date(startsAt.getTime() + dto.durationMinutes * 60_000);
    if (startsAt <= new Date()) {
      throw new BadRequestException('El turno debe tener una fecha y hora futuras.');
    }

    const patient = await this.prisma.paciente.findFirst({
      where: { id: patientId, profesionalId: ownerId, activo: true },
      select: { id: true },
    });
    if (!patient) throw new NotFoundException('No se encontró el paciente.');

    return this.prisma.$transaction(async (transaction) => {
      await this.assertNoOverlap(transaction, ownerId, startsAt, endsAt);
      const appointment = await transaction.agenda.create({
        data: {
          profesionalId: ownerId,
          pacienteId: patientId,
          fechaHoraInicio: startsAt,
          fechaHoraFin: endsAt,
          estado: 'pendiente',
          motivo: dto.reason.trim(),
        },
      });
      const consultation = await transaction.consulta.create({
        data: {
          profesionalId: ownerId,
          pacienteId: patientId,
          agendaId: appointment.id,
          fechaConsulta: startsAt,
          motivoConsulta: dto.reason.trim(),
        },
      });
      const persisted = await transaction.agenda.findUniqueOrThrow({
        where: { id: appointment.id },
        include: {
          paciente: { select: { id: true, nombre: true, apellido: true } },
          consulta: { select: { id: true } },
        },
      });
      return this.toResponse(persisted, consultation.id);
    });
  }

  async update(id: string, dto: UpdateAppointmentDto, professionalId: string) {
    const appointmentId = this.parseId(id, 'turno');
    const ownerId = this.professionalId(professionalId);

    return this.prisma.$transaction(async (transaction) => {
      const current = await transaction.agenda.findFirst({
        where: {
          id: appointmentId,
          profesionalId: ownerId,
          paciente: { profesionalId: ownerId },
        },
        include: { consulta: true },
      });
      if (!current) throw new NotFoundException('No se encontró el turno solicitado.');

      const startsAt = dto.startsAt ? this.parseDate(dto.startsAt) : current.fechaHoraInicio;
      const durationMinutes = dto.durationMinutes
        ?? Math.round((current.fechaHoraFin.getTime() - current.fechaHoraInicio.getTime()) / 60_000);
      const endsAt = new Date(startsAt.getTime() + durationMinutes * 60_000);
      if (dto.startsAt && startsAt <= new Date()) {
        throw new BadRequestException('El nuevo horario debe ser futuro.');
      }
      if (dto.startsAt || dto.durationMinutes) {
        if (current.estado !== 'pendiente' && current.estado !== 'confirmado') {
          throw new BadRequestException('Solo se pueden reprogramar turnos reservados.');
        }
        await this.assertNoOverlap(transaction, ownerId, startsAt, endsAt, current.id);
      }
      if (dto.status === 'attended' && current.estado !== 'pendiente' && current.estado !== 'confirmado') {
        throw new BadRequestException('Solo se pueden marcar como atendidos turnos reservados.');
      }

      const updated = await transaction.agenda.update({
        where: { id: current.id },
        data: {
          fechaHoraInicio: startsAt,
          fechaHoraFin: endsAt,
          ...(dto.status ? { estado: appointmentStates[dto.status] } : {}),
        },
      });

      const consultationData = {
        fechaConsulta: startsAt,
        ...(dto.evolution !== undefined ? { diagnostico: dto.evolution.trim() } : {}),
        ...(dto.indications !== undefined ? { indicaciones: dto.indications.trim() } : {}),
        ...(dto.observations !== undefined ? { observaciones: dto.observations.trim() } : {}),
      };
      const consultation = current.consulta
        ? await transaction.consulta.update({
            where: { id: current.consulta.id },
            data: consultationData,
          })
        : await transaction.consulta.create({
            data: {
              profesionalId: ownerId,
              pacienteId: current.pacienteId,
              agendaId: current.id,
              motivoConsulta: current.motivo,
              ...consultationData,
            },
          });
      if (dto.status === 'attended') {
        const weight = dto.weightKg ?? null;
        const height = dto.heightCm ?? null;
        const hasBodyMeasurement = weight !== null || height !== null || dto.waistCm != null;
        const bmi = weight !== null && height !== null && height > 0
          ? weight / ((height / 100) ** 2)
          : null;
        const measurementData = {
          fechaMedicion: startsAt,
          peso: weight,
          altura: height,
          imc: bmi,
          circunferenciaCintura: dto.waistCm ?? null,
          observaciones: dto.measurementObservations?.trim()
            || (hasBodyMeasurement ? null : 'No se midió'),
        };
        const existingMeasurement = await transaction.medicion.findFirst({
          where: { consultaId: consultation.id },
          select: { id: true },
        });
        if (existingMeasurement) {
          await transaction.medicion.update({
            where: { id: existingMeasurement.id },
            data: measurementData,
          });
        } else {
          await transaction.medicion.create({
            data: {
              pacienteId: current.pacienteId,
              profesionalId: ownerId,
              consultaId: consultation.id,
              ...measurementData,
            },
          });
        }
      }
      const persisted = await transaction.agenda.findUniqueOrThrow({
        where: { id: updated.id },
        include: {
          paciente: { select: { id: true, nombre: true, apellido: true } },
          consulta: { select: { id: true } },
        },
      });
      return this.toResponse(persisted, consultation.id);
    });
  }

  private async assertNoOverlap(
    transaction: Prisma.TransactionClient,
    professionalId: bigint,
    startsAt: Date,
    endsAt: Date,
    ignoredId?: bigint,
  ): Promise<void> {
    const overlap = await transaction.agenda.findFirst({
      where: {
        profesionalId: professionalId,
        estado: { notIn: ['cancelado', 'atendido', 'ausente'] },
        fechaHoraInicio: { lt: endsAt },
        fechaHoraFin: { gt: startsAt },
        ...(ignoredId ? { id: { not: ignoredId } } : {}),
      },
      select: { id: true },
    });
    if (overlap) {
      throw new ConflictException('Ese horario se solapa con otro turno reservado.');
    }
  }

  private parseId(value: string, label: string): bigint {
    if (!/^\d+$/.test(value)) {
      throw new BadRequestException(`El ID de ${label} debe ser numérico.`);
    }
    return BigInt(value);
  }

  private professionalId(value: string): bigint {
    return this.parseId(value, 'profesional');
  }

  private parseDate(value: string): Date {
    const date = new Date(value);
    if (!Number.isFinite(date.getTime())) {
      throw new BadRequestException('La fecha y hora no son válidas.');
    }
    return date;
  }

  private toResponse(
    appointment: {
      id: bigint;
      pacienteId: bigint;
      fechaHoraInicio: Date;
      fechaHoraFin: Date;
      estado: string;
      motivo: string | null;
      observaciones: string | null;
      paciente: { nombre: string; apellido: string };
      consulta: { id: bigint } | null;
    },
    consultationId?: bigint,
  ) {
    return {
      id: appointment.id.toString(),
      patientId: appointment.pacienteId.toString(),
      patientName: `${appointment.paciente.nombre} ${appointment.paciente.apellido}`,
      consultationId: (consultationId ?? appointment.consulta?.id)?.toString() ?? '',
      startsAt: appointment.fechaHoraInicio.toISOString(),
      endsAt: appointment.fechaHoraFin.toISOString(),
      status: responseStates[appointment.estado] ?? 'reserved',
      reason: appointment.motivo,
      observations: appointment.observaciones,
    };
  }
}
