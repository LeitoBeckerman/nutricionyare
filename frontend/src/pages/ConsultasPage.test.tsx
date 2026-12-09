import { fireEvent, render, screen, within } from '@testing-library/react';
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

function fillRequiredFields(reason: string) {
  fireEvent.change(screen.getByLabelText('Motivo *'), { target: { value: reason } });
  fireEvent.change(screen.getByLabelText('Resumen clínico *'), {
    target: { value: 'Resumen clínico de prueba.' },
  });
  fireEvent.change(screen.getByLabelText('Evolución *'), {
    target: { value: 'Evolución de prueba.' },
  });
  fireEvent.change(screen.getByLabelText('Indicaciones *'), {
    target: { value: 'Indicaciones de prueba.' },
  });
  fireEvent.change(screen.getByLabelText('Observaciones *'), {
    target: { value: 'Observaciones de prueba.' },
  });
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

  it('crea un turno vinculado a la consulta futura y bloquea horarios solapados', () => {
    renderConsultasPage();
    fireEvent.change(screen.getByLabelText('Paciente *'), {
      target: { value: 'example-pediatric' },
    });
    fireEvent.change(screen.getByLabelText('Fecha y hora *'), {
      target: { value: '2099-12-31T10:00' },
    });
    fillRequiredFields('Control futuro de seguimiento');
    fireEvent.click(screen.getByRole('button', { name: 'Guardar consulta' }));

    expect(screen.getByRole('status')).toHaveTextContent(
      'Consulta registrada y turno reservado en la agenda compartida.',
    );

    const history = screen.getByRole('region', { name: 'Historial de consultas' });
    const consultationSummary = within(history).getByText('Control futuro de seguimiento');
    fireEvent.click(consultationSummary);
    expect(within(history).getByText(/Turno vinculado ·/)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Fecha y hora *'), {
      target: { value: '2099-12-31T10:30' },
    });
    fillRequiredFields('Consulta solapada');
    fireEvent.click(screen.getByRole('button', { name: 'Guardar consulta' }));

    expect(screen.getByRole('alert')).toHaveTextContent('se solapa con otro turno reservado');
    expect(within(history).queryByText('Consulta solapada')).not.toBeInTheDocument();
  });
});
