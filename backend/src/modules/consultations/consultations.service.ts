import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service.js';
import { CreateConsultationDto } from './dto/create-consultation.dto.js';

@Injectable()
export class ConsultationsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(professionalId: string) {
    const ownerId = this.parseId(professionalId, 'profesional');
    const consultations = await this.prisma.consulta.findMany({
      where: {
        profesionalId: ownerId,
        paciente: { profesionalId: ownerId },
      },
      orderBy: { fechaConsulta: 'desc' },
      include: { agenda: true },
    });
    return consultations.map((consultation) => this.toResponse(consultation));
  }

  async create(dto: CreateConsultationDto, professionalId: string) {
    const ownerId = this.parseId(professionalId, 'profesional');
    const patientId = this.parseId(dto.patientId, 'paciente');
    const startsAt = new Date(dto.startsAt);
    if (!Number.isFinite(startsAt.getTime())) {
      throw new BadRequestException('La fecha y hora de la consulta no son válidas.');
    }

    const patient = await this.prisma.paciente.findFirst({
      where: { id: patientId, profesionalId: ownerId, activo: true },
      select: { id: true },
    });
    if (!patient) throw new NotFoundException('No se encontró el paciente.');

    const isFuture = startsAt.getTime() > Date.now();
    const consultationStatus = isFuture ? 'reserved' : dto.status ?? 'completed';
    if (consultationStatus === 'reserved' && !isFuture) {
      throw new BadRequestException('Un turno reservado debe tener fecha y hora futuras.');
    }
    const durationMinutes = dto.durationMinutes ?? 60;
    if (durationMinutes < 15 || durationMinutes > 480 || durationMinutes % 15 !== 0) {
      throw new BadRequestException('La duración del turno debe estar entre 15 y 480 minutos.');
    }
    const endsAt = new Date(startsAt.getTime() + durationMinutes * 60_000);

    return this.prisma.$transaction(async (transaction) => {
      let agendaId: bigint | null = null;
      if (isFuture) {
        const overlap = await transaction.agenda.findFirst({
          where: {
            profesionalId: ownerId,
            estado: { notIn: ['cancelado', 'atendido', 'ausente'] },
            fechaHoraInicio: { lt: endsAt },
            fechaHoraFin: { gt: startsAt },
          },
          select: { id: true },
        });
        if (overlap) throw new ConflictException('Ese horario se solapa con otro turno reservado.');

        const appointment = await transaction.agenda.create({
          data: {
            profesionalId: ownerId,
            pacienteId: patientId,
            fechaHoraInicio: startsAt,
            fechaHoraFin: endsAt,
            estado: consultationStatus === 'reserved'
              ? 'pendiente'
              : consultationStatus === 'cancelled'
                ? 'cancelado'
                : 'atendido',
            motivo: dto.reason?.trim() || null,
          },
        });
        agendaId = appointment.id;
      }

      const consultation = await transaction.consulta.create({
        data: {
          profesionalId: ownerId,
          pacienteId: patientId,
          agendaId,
          fechaConsulta: startsAt,
          motivoConsulta: dto.reason?.trim() || null,
          evaluacion: dto.clinicalSummary?.trim() || null,
          diagnostico: dto.evolution?.trim() || null,
          indicaciones: dto.indications?.trim() || null,
          observaciones: dto.observations?.trim() || null,
        },
        include: { agenda: true },
      });
      return this.toResponse(consultation);
    });
  }

  private parseId(value: string, label: string): bigint {
    if (!/^\d+$/.test(value)) {
      throw new BadRequestException(`El ID de ${label} debe ser numérico.`);
    }
    return BigInt(value);
  }

  private toResponse(
    consultation: Prisma.ConsultaGetPayload<{ include: { agenda: true } }>,
  ) {
    const appointmentStatus = consultation.agenda?.estado;
    return {
      id: consultation.id.toString(),
      patientId: consultation.pacienteId.toString(),
      appointmentId: consultation.agendaId?.toString() ?? null,
      startsAt: consultation.fechaConsulta.toISOString(),
      reason: consultation.motivoConsulta ?? '',
      clinicalSummary: consultation.evaluacion ?? '',
      evolution: consultation.diagnostico ?? '',
      indications: consultation.indicaciones ?? '',
      observations: consultation.observaciones ?? '',
      status: appointmentStatus === 'cancelado'
        ? 'cancelled'
        : appointmentStatus === 'atendido'
          ? 'completed'
          : appointmentStatus
          ? 'reserved'
          : 'completed',
    };
  }
}
