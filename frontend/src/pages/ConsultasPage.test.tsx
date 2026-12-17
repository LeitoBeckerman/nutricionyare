import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { ConsultationProvider } from '../features/consultations/ConsultationProvider';
import { PatientProvider } from '../features/patients/PatientProvider';
import { ConsultasPage } from './ConsultasPage';

function renderConsultasPage() {
  return render(
    <PatientProvider>
      <ConsultationProvider>
        <MemoryRouter>
          <ConsultasPage />
        </MemoryRouter>
      </ConsultationProvider>
    </PatientProvider>,
  );
}

describe('ConsultasPage', () => {
  it('busca por identificador y muestra el contexto adulto seleccionado', () => {
    renderConsultasPage();

    fireEvent.change(screen.getByLabelText('Buscar por nombre, ID o DNI'), {
      target: { value: 'example-adult' },
    });
    fireEvent.change(screen.getByLabelText('Paciente *'), {
      target: { value: 'example-adult' },
    });

    expect(screen.getByText('ID example-adult')).toBeInTheDocument();
    expect(screen.getByText('Perfil adulto')).toBeInTheDocument();
    expect(screen.getByText('Talla 165 cm · Peso 68 kg · IMC 25.0')).toBeInTheDocument();
  });

  it('mantiene la ficha clínica y el historial sin permitir registrar consultas desde esta pantalla', () => {
    renderConsultasPage();
    fireEvent.change(screen.getByLabelText('Paciente *'), {
      target: { value: 'example-pediatric' },
    });

    expect(screen.getByLabelText('Datos del paciente seleccionado')).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Historial de consultas' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Registrar consulta' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Guardar consulta' })).not.toBeInTheDocument();
  });
});
