import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';

const authMocks = vi.hoisted(() => ({
  loginProfessional: vi.fn(),
  registerProfessional: vi.fn(),
}));
const patientMocks = vi.hoisted(() => ({
  createPatientRecord: vi.fn(),
  getPatientRecords: vi.fn(),
  updatePatientRecord: vi.fn(),
}));
const appointmentMocks = vi.hoisted(() => ({
  getAppointmentRecords: vi.fn(),
}));

vi.mock('./features/auth/authService', () => authMocks);
vi.mock('./features/patients/patientService', () => patientMocks);
vi.mock('./features/consultations/appointmentService', () => appointmentMocks);

describe('app authentication flow', () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    window.history.replaceState({}, '', '/');
    authMocks.loginProfessional.mockResolvedValue({
      accessToken: 'signed-token',
      professional: {
        id: '7',
        nombre: 'Ana',
        apellido: 'Nutricionista',
        email: 'ana@example.com',
      },
    });
    authMocks.registerProfessional.mockResolvedValue({
      message: 'Profesional registrado. Ya podés iniciar sesión.',
    });
    patientMocks.getPatientRecords.mockResolvedValue([]);
    appointmentMocks.getAppointmentRecords.mockResolvedValue([]);
  });

  it('requires login before opening the home dashboard', async () => {
    render(<App />);

    expect(await screen.findByRole('heading', { name: 'Qué bueno verte' }))
      .toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Un espacio para cuidar mejor.' }))
      .not.toBeInTheDocument();
  });

  it('opens the current dashboard after successful login', async () => {
    window.history.replaceState({}, '', '/login');
    render(<App />);

    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'ana@example.com' },
    });
    fireEvent.change(screen.getByLabelText('Contraseña'), {
      target: { value: 'correct-password' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }));

    expect(await screen.findByRole('heading', { name: 'Un espacio para cuidar mejor.' }))
      .toBeInTheDocument();
    expect(authMocks.loginProfessional).toHaveBeenCalledWith({
      email: 'ana@example.com',
      password: 'correct-password',
    });
    expect(window.sessionStorage.getItem('nutriquenta_session')).toContain('signed-token');
  });

  it('registers a professional and returns to login with confirmation', async () => {
    window.history.replaceState({}, '', '/registro');
    render(<App />);

    fireEvent.change(screen.getByLabelText('Nombre'), { target: { value: 'Ana' } });
    fireEvent.change(screen.getByLabelText('Apellido'), { target: { value: 'Nutricionista' } });
    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'ana@example.com' },
    });
    fireEvent.change(screen.getByLabelText('Contraseña'), {
      target: { value: 'long-secure-password' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Dar de alta profesional' }));

    expect(await screen.findByText('Profesional registrado. Ya podés iniciar sesión.'))
      .toBeInTheDocument();
    expect(authMocks.registerProfessional).toHaveBeenCalledWith(
      expect.objectContaining({
        nombre: 'Ana',
        apellido: 'Nutricionista',
        email: 'ana@example.com',
      }),
    );
  });
});
