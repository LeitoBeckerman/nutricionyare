import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { PatientProvider } from '../features/patients/PatientProvider';
import { HomePage } from './HomePage';
import { PacientesPage } from './PacientesPage';

describe('PacientesPage', () => {
  it('agrega un perfil pediátrico y actualiza el contador del inicio', () => {
    render(
      <PatientProvider>
        <MemoryRouter initialEntries={['/']}>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/pacientes" element={<PacientesPage />} />
          </Routes>
        </MemoryRouter>
      </PatientProvider>,
    );

    fireEvent.click(screen.getByRole('link', { name: /Pacientes: Perfiles pediátricos/ }));
    fireEvent.change(screen.getByLabelText('Nombre o identificador'), {
      target: { value: 'Luna Ejemplo' },
    });
    fireEvent.change(screen.getByLabelText('Edad (meses)'), { target: { value: '24' } });
    fireEvent.change(screen.getByLabelText('Talla (cm)'), { target: { value: '87.5' } });
    fireEvent.change(screen.getByLabelText('Peso (kg)'), { target: { value: '12.3' } });
    fireEvent.change(screen.getByLabelText('Lactancia / fórmula'), {
      target: { value: 'Fórmula' },
    });
    fireEvent.change(screen.getByLabelText('Pautas de seguridad alimentaria'), {
      target: { value: 'Cortar alimentos redondos.' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Agregar paciente' }));

    expect(screen.getByRole('button', { name: /Luna Ejemplo/ })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('link', { name: '← Inicio' }));
    expect(screen.getByLabelText('3 pacientes')).toBeInTheDocument();
  });

  it('calcula el IMC adulto y permite agregar el perfil', () => {
    render(
      <PatientProvider>
        <MemoryRouter initialEntries={['/pacientes']}>
          <PacientesPage />
        </MemoryRouter>
      </PatientProvider>,
    );

    fireEvent.change(screen.getByLabelText('Tipo de perfil'), {
      target: { value: 'adult' },
    });
    fireEvent.change(screen.getByLabelText('Nombre o identificador'), {
      target: { value: 'Alex Ejemplo' },
    });
    fireEvent.change(screen.getByLabelText('Peso (kg)'), { target: { value: '70' } });
    fireEvent.change(screen.getByLabelText('Talla (cm)'), { target: { value: '170' } });
    fireEvent.change(screen.getByLabelText('Grasa corporal (%)'), {
      target: { value: '22.5' },
    });

    expect(screen.getByLabelText('IMC calculado')).toHaveTextContent('24.2');
    fireEvent.click(screen.getByRole('button', { name: 'Agregar paciente' }));
    expect(screen.getByRole('button', { name: /Alex Ejemplo/ })).toBeInTheDocument();
  });

  it('carga en el formulario el perfil seleccionado para editarlo', () => {
    render(
      <PatientProvider>
        <MemoryRouter initialEntries={['/pacientes']}>
          <PacientesPage />
        </MemoryRouter>
      </PatientProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: /Paciente adulto de ejemplo/ }));

    expect(screen.getByLabelText('Nombre o identificador')).toHaveValue(
      'Paciente adulto de ejemplo',
    );
    expect(screen.getByRole('button', { name: 'Guardar cambios' })).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Peso (kg)'), { target: { value: '72' } });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    expect(screen.getByRole('button', { name: /Paciente adulto de ejemplo.*72 kg/ })).toBeInTheDocument();
  });
});
