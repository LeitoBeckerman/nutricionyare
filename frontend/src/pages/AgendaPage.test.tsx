import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { Link, MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { ConsultationProvider } from '../features/consultations/ConsultationProvider';
import { useConsultations } from '../features/consultations/useConsultations';
import { PatientProvider } from '../features/patients/PatientProvider';
import { AgendaPage } from './AgendaPage';
import { ConsultasPage } from './ConsultasPage';

function SharedStateProbe() {
  const { appointments, consultations } = useConsultations();
  return (
    <div>
      <output data-testid="shared-counts">
        {appointments.length} turnos · {consultations.length} consultas
      </output>
      {appointments.map((appointment) => {
        const consultation = consultations.find(
          (item) => item.id === appointment.consultationId,
        );
        return (
          <output data-testid={`record-${appointment.id}`} key={appointment.id}>
            {appointment.patientId}|{appointment.consultationId}|{appointment.startsAt}|
            {appointment.durationMinutes}|{appointment.status}|{consultation?.startsAt}|
            {consultation?.status}|{consultation?.reason}|{consultation?.evolution}
          </output>
        );
      })}
    </div>
  );
}

function renderAgendaFlow(initialPath = '/agenda') {
  return render(
    <PatientProvider>
      <ConsultationProvider>
        <MemoryRouter initialEntries={[initialPath]}>
          <nav>
            <Link to="/agenda">Abrir Agenda</Link>
            <Link to="/consultas">Abrir Consultas</Link>
          </nav>
          <Routes>
            <Route path="/agenda" element={<AgendaPage />} />
            <Route path="/consultas" element={<ConsultasPage />} />
          </Routes>
          <SharedStateProbe />
        </MemoryRouter>
      </ConsultationProvider>
    </PatientProvider>,
  );
}

function createAppointment(reason: string) {
  fireEvent.change(screen.getByLabelText('Paciente *'), {
    target: { value: 'example-adult' },
  });
  fireEvent.change(screen.getByLabelText('Fecha y hora *'), {
    target: { value: '2099-12-31T10:00' },
  });
  fireEvent.change(screen.getByLabelText('Duración (horas) *'), {
    target: { value: '1.5' },
  });
  fireEvent.change(screen.getByLabelText('Motivo *'), { target: { value: reason } });
  fireEvent.click(screen.getByRole('button', { name: 'Guardar turno' }));
}

function openAppointmentDetails(reason: string) {
  const reasonElement = screen.getByText(reason);
  const details = reasonElement.closest('details');
  if (!details) {
    throw new Error(`No se encontró el detalle del turno "${reason}".`);
  }
  fireEvent.click(reasonElement);
  return within(details);
}

describe('AgendaPage', () => {
  it('muestra en Agenda el turno creado desde Consultas con el mismo vínculo', async () => {
    renderAgendaFlow('/consultas');
    fireEvent.change(screen.getByLabelText('Paciente *'), {
      target: { value: 'example-adult' },
    });
    fireEvent.change(screen.getByLabelText('Fecha y hora *'), {
      target: { value: '2099-12-31T10:00' },
    });
    fireEvent.change(screen.getByLabelText('Motivo *'), {
      target: { value: 'Reserva creada desde Consultas' },
    });
    fireEvent.change(screen.getByLabelText('Resumen clínico *'), {
      target: { value: 'Resumen clínico inicial.' },
    });
    fireEvent.change(screen.getByLabelText('Evolución *'), {
      target: { value: 'Primera evolución.' },
    });
    fireEvent.change(screen.getByLabelText('Indicaciones *'), {
      target: { value: 'Indicaciones iniciales.' },
    });
    fireEvent.change(screen.getByLabelText('Observaciones *'), {
      target: { value: 'Observaciones iniciales.' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar consulta' }));

    await screen.findByText('Consulta registrada y turno reservado en la agenda compartida.');
    fireEvent.click(screen.getByRole('link', { name: 'Abrir Agenda' }));

    expect(screen.getByText('Reserva creada desde Consultas')).toBeInTheDocument();
    expect(screen.getByTestId('shared-counts')).toHaveTextContent('3 turnos · 3 consultas');
    expect(screen.getByTestId('record-appointment-1')).toHaveTextContent(
      'example-adult|consultation-1|',
    );
  });

  it('muestra los turnos compartidos y crea una consulta vinculada sin duplicados', () => {
    renderAgendaFlow();
    createAppointment('Primera visita desde Agenda');

    expect(screen.getByTestId('shared-counts')).toHaveTextContent('3 turnos · 3 consultas');
    expect(screen.getByTestId('record-appointment-1')).toHaveTextContent(
      'example-adult|consultation-1|',
    );
    expect(screen.getByTestId('record-appointment-1')).toHaveTextContent('|90|reserved|');

    fireEvent.click(screen.getByRole('link', { name: 'Abrir Consultas' }));
    fireEvent.change(screen.getByLabelText('Paciente *'), {
      target: { value: 'example-adult' },
    });
    const history = screen.getByRole('region', { name: 'Historial de consultas' });
    expect(within(history).getByText('Primera visita desde Agenda')).toBeInTheDocument();
    expect(within(history).getByText('Turno reservado')).toBeInTheDocument();
    expect(within(history).getAllByText('Primera visita desde Agenda')).toHaveLength(1);
  });

  it('reprograma el turno y actualiza la consulta vinculada conservando un solo registro', async () => {
    renderAgendaFlow();
    createAppointment('Control para reprogramar');

    const appointmentDetails = openAppointmentDetails('Control para reprogramar');
    fireEvent.change(appointmentDetails.getByLabelText('Nueva fecha y hora'), {
      target: { value: '2099-12-31T12:00' },
    });
    const rescheduleForm = appointmentDetails.getByLabelText('Nueva fecha y hora').closest('form');
    if (!rescheduleForm) throw new Error('No se encontró el formulario de reprogramación.');
    fireEvent.submit(rescheduleForm);

    const record = screen.getByTestId('record-appointment-1');
    const updatedStartsAt = new Date('2099-12-31T12:00').toISOString();
    await waitFor(() => {
      expect(record).toHaveTextContent(`|${updatedStartsAt}|90|reserved|${updatedStartsAt}|reserved|`);
    });
    expect(screen.getByTestId('shared-counts')).toHaveTextContent('3 turnos · 3 consultas');

    fireEvent.click(screen.getByRole('link', { name: 'Abrir Consultas' }));
    fireEvent.change(screen.getByLabelText('Paciente *'), {
      target: { value: 'example-adult' },
    });
    const history = screen.getByRole('region', { name: 'Historial de consultas' });
    expect(within(history).getByText('Control para reprogramar')).toBeInTheDocument();
  });

  it('cancela sin borrar el historial y sincroniza la atención con evolución e indicaciones', async () => {
    renderAgendaFlow();
    createAppointment('Turno para cancelar');

    const appointmentDetails = openAppointmentDetails('Turno para cancelar');
    fireEvent.click(appointmentDetails.getByRole('button', { name: 'Cancelar turno' }));
    expect(screen.getByTestId('record-appointment-1')).toHaveTextContent(
      '|cancelled|',
    );
    expect(screen.getByTestId('shared-counts')).toHaveTextContent('3 turnos · 3 consultas');
    await screen.findByText(/el historial de consulta se conservó/);

    const reservedDetails = openAppointmentDetails('Control pediátrico');
    fireEvent.change(reservedDetails.getByLabelText('Evolución'), {
      target: { value: 'Evolución registrada desde Agenda.' },
    });
    fireEvent.change(reservedDetails.getByLabelText('Indicaciones'), {
      target: { value: 'Indicaciones posteriores a la consulta.' },
    });
    fireEvent.change(reservedDetails.getByLabelText('Observaciones'), {
      target: { value: 'Seguimiento sin novedades.' },
    });
    fireEvent.change(reservedDetails.getByLabelText('Peso (kg)'), {
      target: { value: '72.5' },
    });
    fireEvent.change(reservedDetails.getByLabelText('Talla (cm)'), {
      target: { value: '175' },
    });
    fireEvent.click(reservedDetails.getByRole('button', { name: 'Confirmar atención' }));

    await waitFor(() => {
      expect(screen.getByTestId('record-appointment-example-reserved')).toHaveTextContent('|attended|');
    });
    expect(await screen.findByText(/Atención, consulta y medición guardadas/)).toBeInTheDocument();
    expect(screen.getByTestId('record-appointment-example-reserved')).toHaveTextContent(
      '|attended|',
    );
    expect(screen.getByTestId('record-appointment-example-reserved')).toHaveTextContent(
      '|completed|Control pediátrico|Evolución registrada desde Agenda.',
    );
    expect(screen.getByTestId('shared-counts')).toHaveTextContent('3 turnos · 3 consultas');

    fireEvent.click(screen.getByRole('link', { name: 'Abrir Consultas' }));
    fireEvent.change(screen.getByLabelText('Paciente *'), {
      target: { value: 'example-pediatric' },
    });
    const history = screen.getByRole('region', { name: 'Historial de consultas' });
    expect(within(history).getByText('Realizada')).toBeInTheDocument();
    expect(within(history).getByText('Evolución registrada desde Agenda.')).toBeInTheDocument();
  });
});
