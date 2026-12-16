import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Prisma } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { PrismaService } from '../../database/prisma.service.js';
import { LoginProfessionalDto } from './dto/login-professional.dto.js';
import { RegisterProfessionalDto } from './dto/register-professional.dto.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async register(dto: RegisterProfessionalDto) {
    if (Buffer.byteLength(dto.password, 'utf8') > 72) {
      throw new BadRequestException('La contraseña no puede superar los 72 bytes.');
    }

    const email = dto.email.trim().toLowerCase();
    const passwordHash = await bcrypt.hash(dto.password, 12);
    try {
      const professional = await this.prisma.profesional.create({
        data: {
          nombre: dto.nombre.trim(),
          apellido: dto.apellido.trim(),
          email,
          passwordHash,
          matriculaProfesional: dto.matricula_profesional?.trim() || null,
        },
        select: {
          id: true,
          nombre: true,
          apellido: true,
          email: true,
          matriculaProfesional: true,
        },
      });

      return {
        message: 'Profesional registrado. Ya podés iniciar sesión.',
        professional: { ...professional, id: professional.id.toString() },
      };
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError
        && error.code === 'P2002'
      ) {
        const target = Array.isArray(error.meta?.target)
          ? error.meta.target.join(' ')
          : String(error.meta?.target ?? '');
        const duplicatedField = target.includes('matricula')
          ? 'matrícula profesional'
          : 'email';
        throw new ConflictException(`Ya existe un profesional con ese ${duplicatedField}.`);
      }
      throw error;
    }
  }

  async login(dto: LoginProfessionalDto) {
    if (Buffer.byteLength(dto.password, 'utf8') > 72) {
      throw new UnauthorizedException('Email o contraseña incorrectos.');
    }
    const professional = await this.prisma.profesional.findUnique({
      where: { email: dto.email.trim().toLowerCase() },
    });
    if (
      !professional
      || !professional.activo
      || !(await bcrypt.compare(dto.password, professional.passwordHash))
    ) {
      throw new UnauthorizedException('Email o contraseña incorrectos.');
    }

    const professionalInfo = {
      id: professional.id.toString(),
      nombre: professional.nombre,
      apellido: professional.apellido,
      email: professional.email,
    };
    const accessToken = await this.jwtService.signAsync({
      sub: professionalInfo.id,
      email: professionalInfo.email,
    });
    return { accessToken, professional: professionalInfo };
  }
}
