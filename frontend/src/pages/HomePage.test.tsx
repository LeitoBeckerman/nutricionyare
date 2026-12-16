import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { PatientProvider } from '../features/patients/PatientProvider';
import { ConsultationProvider } from '../features/consultations/ConsultationProvider';
import { PlanProvider } from '../features/plans/PlanProvider';
import { HomePage } from './HomePage';

describe('HomePage', () => {
  it('muestra el resumen del consultorio y conserva la comprobación de la API', () => {
    render(
      <PatientProvider>
        <ConsultationProvider>
          <PlanProvider>
            <MemoryRouter>
              <HomePage />
            </MemoryRouter>
          </PlanProvider>
        </ConsultationProvider>
      </PatientProvider>,
    );

    expect(screen.getByRole('heading', { name: 'Un espacio para cuidar mejor.' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Agenda de hoy' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Tu espacio de trabajo' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Probar conexión con la API' })).toBeInTheDocument();
    expect(screen.getByLabelText('2 pacientes')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Pacientes: Perfiles pediátricos/ })).toHaveAttribute(
      'href',
      '/pacientes',
    );
    expect(screen.getByRole('link', { name: /Consultas: Seguimiento/ })).toHaveAttribute(
      'href',
      '/consultas',
    );
    expect(screen.getByRole('link', { name: /Agenda: Turnos flexibles/ })).toHaveAttribute(
      'href',
      '/agenda',
    );
    expect(screen.getByRole('link', { name: /Planes alimentarios: Pautas/ })).toHaveAttribute(
      'href',
      '/planes',
    );
    expect(screen.getByRole('link', { name: /Recetario: Ideas/ })).toHaveAttribute(
      'href',
      '/recetario',
    );
  });
});
