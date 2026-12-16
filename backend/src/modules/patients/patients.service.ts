import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service.js';
import { CreatePatientDto } from './dto/create-patient.dto.js';
import { UpdatePatientDto } from './dto/update-patient.dto.js';

@Injectable()
export class PatientsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {}

  async findAll() {
    const profesionalId = this.getProfessionalId();
    const patients = await this.prisma.paciente.findMany({
      where: { profesionalId, activo: true },
      orderBy: [{ apellido: 'asc' }, { nombre: 'asc' }],
    });

    return patients.map((patient) => this.toResponse(patient));
  }

  async create(dto: CreatePatientDto) {
    const patient = await this.prisma.paciente.create({
      data: {
        profesionalId: this.getProfessionalId(),
        nombre: dto.name.trim(),
        apellido: dto.surname.trim(),
        dni: this.optionalValue(dto.dni),
        fechaNacimiento: dto.dateOfBirth ? new Date(dto.dateOfBirth) : null,
        sexo: this.optionalValue(dto.sex),
        email: this.optionalValue(dto.email),
        telefono: this.optionalValue(dto.phone),
        direccion: this.optionalValue(dto.address),
        observaciones: this.optionalValue(dto.observations),
      },
    });

    return this.toResponse(patient);
  }

  async update(id: string, dto: UpdatePatientDto) {
    const patientId = this.parsePatientId(id);
    const profesionalId = this.getProfessionalId();
    const existing = await this.prisma.paciente.findFirst({
      where: { id: patientId, profesionalId, activo: true },
      select: { id: true },
    });
    if (!existing) {
      throw new NotFoundException('No se encontró el paciente.');
    }

    const data: Prisma.PacienteUpdateInput = {};
    if (dto.name !== undefined) data.nombre = dto.name.trim();
    if (dto.surname !== undefined) data.apellido = dto.surname.trim();
    if (dto.dni !== undefined) data.dni = this.optionalValue(dto.dni);
    if (dto.dateOfBirth !== undefined) {
      data.fechaNacimiento = dto.dateOfBirth ? new Date(dto.dateOfBirth) : null;
    }
    if (dto.sex !== undefined) data.sexo = this.optionalValue(dto.sex);
    if (dto.email !== undefined) data.email = this.optionalValue(dto.email);
    if (dto.phone !== undefined) data.telefono = this.optionalValue(dto.phone);
    if (dto.address !== undefined) data.direccion = this.optionalValue(dto.address);
    if (dto.observations !== undefined) {
      data.observaciones = this.optionalValue(dto.observations);
    }

    const patient = await this.prisma.paciente.update({
      where: { id: patientId },
      data,
    });
    return this.toResponse(patient);
  }

  private getProfessionalId(): bigint {
    const configuredId = this.configService.get<number>('defaultProfessionalId');
    if (!configuredId || !Number.isSafeInteger(configuredId) || configuredId <= 0) {
      throw new InternalServerErrorException(
        'Configura DEFAULT_PROFESSIONAL_ID con el ID de un profesional existente.',
      );
    }
    return BigInt(configuredId);
  }

  private parsePatientId(id: string): bigint {
    if (!/^\d+$/.test(id)) {
      throw new BadRequestException('El ID del paciente debe ser numérico.');
    }
    return BigInt(id);
  }

  private optionalValue(value: string | undefined): string | null {
    const trimmed = value?.trim();
    return trimmed ? trimmed : null;
  }

  private toResponse(patient: {
    id: bigint;
    nombre: string;
    apellido: string;
    dni: string | null;
    fechaNacimiento: Date | null;
    sexo: string | null;
    email: string | null;
    telefono: string | null;
    direccion: string | null;
    observaciones: string | null;
    activo: boolean;
  }) {
    return {
      id: patient.id.toString(),
      name: patient.nombre,
      surname: patient.apellido,
      dni: patient.dni,
      dateOfBirth: patient.fechaNacimiento?.toISOString().slice(0, 10) ?? null,
      sex: patient.sexo,
      email: patient.email,
      phone: patient.telefono,
      address: patient.direccion,
      observations: patient.observaciones,
      active: patient.activo,
    };
  }
}
