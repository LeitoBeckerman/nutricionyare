import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service.js';
import { CreateAntecedentDto } from './dto/create-antecedent.dto.js';
import { CreateMeasurementDto } from './dto/create-measurement.dto.js';

@Injectable()
export class ClinicalRecordsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAttentions(
    patientId: string,
    professionalId: string,
    from: string,
    to: string,
  ) {
    const ownerId = this.parseId(professionalId, 'profesional');
    const patient = await this.findPatient(patientId, ownerId);
    const rangeStart = this.parseDate(from, 'fecha inicial');
    const rangeEnd = this.parseDate(to, 'fecha final');
    if (rangeStart > rangeEnd) {
      throw new BadRequestException('La fecha inicial debe ser anterior a la fecha final.');
    }

    const attentions = await this.prisma.consulta.findMany({
      where: {
        profesionalId: ownerId,
        pacienteId: patient.id,
        fechaConsulta: { gte: rangeStart, lte: rangeEnd },
        agenda: { is: { estado: 'atendido' } },
      },
      include: {
        agenda: { select: { id: true, fechaHoraInicio: true, fechaHoraFin: true } },
        mediciones: {
          orderBy: { fechaMedicion: 'desc' },
          take: 1,
        },
      },
      orderBy: { fechaConsulta: 'desc' },
    });

    return attentions.map((attention) => {
      const measurement = attention.mediciones[0];
      return {
        id: attention.id.toString(),
        patientId: attention.pacienteId.toString(),
        appointmentId: attention.agendaId?.toString() ?? null,
        attendedAt: attention.fechaConsulta.toISOString(),
        reason: attention.motivoConsulta,
        clinicalSummary: attention.evaluacion,
        evolution: attention.diagnostico,
        indications: attention.indicaciones,
        observations: attention.observaciones,
        durationMinutes: attention.agenda
          ? Math.round(
              (attention.agenda.fechaHoraFin.getTime()
                - attention.agenda.fechaHoraInicio.getTime()) / 60_000,
            )
          : null,
        measurement: measurement
          ? {
              id: measurement.id.toString(),
              measuredAt: measurement.fechaMedicion.toISOString(),
              weightKg: measurement.peso === null ? null : Number(measurement.peso),
              heightCm: measurement.altura === null ? null : Number(measurement.altura),
              bmi: measurement.imc === null ? null : Number(measurement.imc),
              waistCm: measurement.circunferenciaCintura === null
                ? null
                : Number(measurement.circunferenciaCintura),
              observations: measurement.observaciones,
            }
          : null,
      };
    });
  }

  async findMeasurements(patientId: string, professionalId: string) {
    const ownerId = this.parseId(professionalId, 'profesional');
    const patient = await this.findPatient(patientId, ownerId);
    const records = await this.prisma.medicion.findMany({
      where: { pacienteId: patient.id, profesionalId: ownerId },
      orderBy: { fechaMedicion: 'desc' },
    });
    return records.map((record) => ({
      id: record.id.toString(),
      patientId: record.pacienteId.toString(),
      consultationId: record.consultaId?.toString() ?? null,
      measuredAt: record.fechaMedicion.toISOString(),
      weightKg: record.peso === null ? null : Number(record.peso),
      heightCm: record.altura === null ? null : Number(record.altura),
      bmi: record.imc === null ? null : Number(record.imc),
      waistCm: record.circunferenciaCintura === null
        ? null
        : Number(record.circunferenciaCintura),
      otherMeasurements: record.otrasMedidas,
      observations: record.observaciones,
    }));
  }

  async createMeasurement(
    patientId: string,
    dto: CreateMeasurementDto,
    professionalId: string,
  ) {
    const ownerId = this.parseId(professionalId, 'profesional');
    const patient = await this.findPatient(patientId, ownerId);
    const measuredAt = new Date(dto.measuredAt);
    if (!Number.isFinite(measuredAt.getTime())) {
      throw new BadRequestException('La fecha de medición no es válida.');
    }
    let consultationId: bigint | null = null;
    if (dto.consultationId) {
      consultationId = this.parseId(dto.consultationId, 'consulta');
      const consultation = await this.prisma.consulta.findFirst({
        where: {
          id: consultationId,
          pacienteId: patient.id,
          profesionalId: ownerId,
        },
        select: { id: true },
      });
      if (!consultation) throw new NotFoundException('No se encontró la consulta vinculada.');
    }
    const weight = dto.weightKg;
    const height = dto.heightCm;
    const bmi = weight !== undefined && height !== undefined && height > 0
      ? weight / ((height / 100) ** 2)
      : undefined;
    const record = await this.prisma.medicion.create({
      data: {
        pacienteId: patient.id,
        profesionalId: ownerId,
        consultaId: consultationId,
        fechaMedicion: measuredAt,
        ...(weight !== undefined ? { peso: weight } : {}),
        ...(height !== undefined ? { altura: height } : {}),
        ...(bmi !== undefined ? { imc: bmi } : {}),
        ...(dto.waistCm !== undefined ? { circunferenciaCintura: dto.waistCm } : {}),
        otrasMedidas: dto.otherMeasurements
          ? JSON.parse(JSON.stringify(dto.otherMeasurements)) as Prisma.InputJsonValue
          : Prisma.JsonNull,
        observaciones: dto.observations?.trim() || null,
      },
    });
    return {
      id: record.id.toString(),
      patientId: record.pacienteId.toString(),
      consultationId: record.consultaId?.toString() ?? null,
      measuredAt: record.fechaMedicion.toISOString(),
      weightKg: record.peso === null ? null : Number(record.peso),
      heightCm: record.altura === null ? null : Number(record.altura),
      bmi: record.imc === null ? null : Number(record.imc),
      waistCm: record.circunferenciaCintura === null
        ? null
        : Number(record.circunferenciaCintura),
      otherMeasurements: record.otrasMedidas,
      observations: record.observaciones,
    };
  }

  async findAntecedents(patientId: string, professionalId: string) {
    const ownerId = this.parseId(professionalId, 'profesional');
    const patient = await this.findPatient(patientId, ownerId);
    const records = await this.prisma.antecedentePaciente.findMany({
      where: { pacienteId: patient.id, profesionalId: ownerId },
      orderBy: [{ fechaRegistro: 'desc' }, { id: 'desc' }],
    });
    return records.map((record) => ({
      id: record.id.toString(),
      patientId: record.pacienteId.toString(),
      type: record.tipo,
      description: record.descripcion,
      recordedAt: record.fechaRegistro.toISOString().slice(0, 10),
      observations: record.observaciones,
    }));
  }

  async createAntecedent(
    patientId: string,
    dto: CreateAntecedentDto,
    professionalId: string,
  ) {
    const ownerId = this.parseId(professionalId, 'profesional');
    const patient = await this.findPatient(patientId, ownerId);
    const recordedAt = new Date(`${dto.recordedAt}T00:00:00.000Z`);
    if (!Number.isFinite(recordedAt.getTime())) {
      throw new BadRequestException('La fecha del antecedente no es válida.');
    }
    const record = await this.prisma.antecedentePaciente.create({
      data: {
        pacienteId: patient.id,
        profesionalId: ownerId,
        tipo: dto.type,
        descripcion: dto.description.trim(),
        fechaRegistro: recordedAt,
        observaciones: dto.observations?.trim() || null,
      },
    });
    return {
      id: record.id.toString(),
      patientId: record.pacienteId.toString(),
      type: record.tipo,
      description: record.descripcion,
      recordedAt: record.fechaRegistro.toISOString().slice(0, 10),
      observations: record.observaciones,
    };
  }

  private async findPatient(patientId: string, professionalId: bigint) {
    const id = this.parseId(patientId, 'paciente');
    const patient = await this.prisma.paciente.findFirst({
      where: { id, profesionalId: professionalId, activo: true },
      select: { id: true },
    });
    if (!patient) throw new NotFoundException('No se encontró el paciente.');
    return patient;
  }

  private parseId(value: string, label: string): bigint {
    if (!/^\d+$/.test(value)) {
      throw new BadRequestException(`El ID de ${label} debe ser numérico.`);
    }
    return BigInt(value);
  }

  private parseDate(value: string, label: string): Date {
    const date = new Date(value);
    if (!value || !Number.isFinite(date.getTime())) {
      throw new BadRequestException(`La ${label} no es válida.`);
    }
    return date;
  }
}
