import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from './auth.service.js';

describe('AuthService', () => {
  const prisma = {
    profesional: {
      create: vi.fn(),
      findUnique: vi.fn(),
    },
  };
  const jwtService = { signAsync: vi.fn() };
  const service = new AuthService(
    prisma as never,
    jwtService as never,
  );

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('stores a bcrypt hash and returns no password hash during registration', async () => {
    prisma.profesional.create.mockImplementation(async ({ data }) => ({
      id: 8n,
      nombre: data.nombre,
      apellido: data.apellido,
      email: data.email,
      matriculaProfesional: data.matriculaProfesional,
    }));

    const result = await service.register({
      nombre: 'Ana',
      apellido: 'Díaz',
      email: 'ANA@example.com',
      password: 'a-secure-password',
      matricula_profesional: '',
    });

    const storedPasswordHash = prisma.profesional.create.mock.calls[0][0].data.passwordHash;
    expect(storedPasswordHash).not.toBe('a-secure-password');
    expect(await bcrypt.compare('a-secure-password', storedPasswordHash)).toBe(true);
    expect(prisma.profesional.create.mock.calls[0][0].data.email).toBe('ana@example.com');
    expect(result.professional.id).toBe('8');
    expect(result.professional).not.toHaveProperty('passwordHash');
  });

  it('returns a conflict for a duplicate email', async () => {
    prisma.profesional.create.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('Duplicate email', {
        code: 'P2002',
        clientVersion: '6.19.3',
        meta: { target: ['email'] },
      }),
    );

    await expect(service.register({
      nombre: 'Ana',
      apellido: 'Díaz',
      email: 'ana@example.com',
      password: 'a-secure-password',
    })).rejects.toBeInstanceOf(ConflictException);
  });

  it('issues a token for an active professional and rejects inactive users', async () => {
    const passwordHash = await bcrypt.hash('a-secure-password', 4);
    prisma.profesional.findUnique.mockResolvedValue({
      id: 8n,
      nombre: 'Ana',
      apellido: 'Díaz',
      email: 'ana@example.com',
      passwordHash,
      activo: true,
    });
    jwtService.signAsync.mockResolvedValue('signed-token');

    const result = await service.login({
      email: 'ANA@example.com',
      password: 'a-secure-password',
    });
    expect(result.accessToken).toBe('signed-token');
    expect(jwtService.signAsync).toHaveBeenCalledWith({
      sub: '8',
      email: 'ana@example.com',
    });

    prisma.profesional.findUnique.mockResolvedValue({
      id: 8n,
      email: 'ana@example.com',
      passwordHash,
      activo: false,
    });
    await expect(service.login({
      email: 'ana@example.com',
      password: 'a-secure-password',
    })).rejects.toBeInstanceOf(UnauthorizedException);
  });
});
