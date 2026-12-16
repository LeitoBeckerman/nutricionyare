import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PatientProvider } from '../features/patients/PatientProvider';
import { PacientesPage } from './PacientesPage';

const { createPatientRecord, getPatientRecords, updatePatientRecord } = vi.hoisted(() => ({
  createPatientRecord: vi.fn(),
  getPatientRecords: vi.fn(),
  updatePatientRecord: vi.fn(),
}));

vi.mock('../features/patients/patientService', () => ({
  createPatientRecord,
  getPatientRecords,
  updatePatientRecord,
}));

const storedPatient = {
  id: '42',
  name: 'Marta',
  surname: 'Díaz',
  dni: '30123456',
  dateOfBirth: '1990-04-15',
  sex: 'Femenino',
  email: 'marta@example.com',
  phone: '+54 11 1234-5678',
  address: 'Calle 123',
  observations: 'Control anual',
  active: true,
};

describe('PacientesPage', () => {
  beforeEach(() => {
    window.sessionStorage.setItem('nutriquenta_session', JSON.stringify({
      accessToken: 'test-token',
      professional: {
        id: '7',
        nombre: 'Ana',
        apellido: 'Díaz',
        email: 'ana@example.com',
      },
    }));
    vi.clearAllMocks();
    getPatientRecords.mockResolvedValue([]);
    createPatientRecord.mockResolvedValue(storedPatient);
    updatePatientRecord.mockResolvedValue(storedPatient);
  });

  it('guarda los datos del esquema de pacientes y muestra el ID asignado por la base', async () => {
    render(
      <PatientProvider>
        <MemoryRouter initialEntries={['/pacientes']}>
          <PacientesPage />
        </MemoryRouter>
      </PatientProvider>,
    );

    fireEvent.change(screen.getByLabelText('Nombre'), { target: { value: 'Marta' } });
    fireEvent.change(screen.getByLabelText('Apellido'), { target: { value: 'Díaz' } });
    fireEvent.change(screen.getByLabelText('DNI'), { target: { value: '30123456' } });
    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'marta@example.com' },
    });
    fireEvent.change(screen.getByLabelText('Teléfono'), {
      target: { value: '+54 11 1234-5678' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Agregar paciente' }));

    expect(await screen.findByText('Paciente guardado en la base de datos y agregado al listado.'))
      .toBeInTheDocument();
    expect(createPatientRecord).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Marta',
        surname: 'Díaz',
        dni: '30123456',
        email: 'marta@example.com',
        phone: '+54 11 1234-5678',
      }),
    );
    expect(screen.getByRole('button', { name: /Marta Díaz/ })).toBeInTheDocument();
    expect(screen.getAllByText('ID 42')).toHaveLength(2);
  });

  it('carga registros guardados y persiste sus cambios', async () => {
    getPatientRecords.mockResolvedValue([storedPatient]);
    render(
      <PatientProvider>
        <MemoryRouter initialEntries={['/pacientes']}>
          <PacientesPage />
        </MemoryRouter>
      </PatientProvider>,
    );

    fireEvent.click(await screen.findByRole('button', { name: /Marta Díaz/ }));
    fireEvent.change(screen.getByLabelText('Teléfono'), {
      target: { value: '+54 11 9999-0000' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    await waitFor(() => {
      expect(updatePatientRecord).toHaveBeenCalledWith(
        '42',
        expect.objectContaining({ phone: '+54 11 9999-0000' }),
      );
    });
  });
});
