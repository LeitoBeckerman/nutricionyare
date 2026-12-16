import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useConsultations } from '../features/consultations/useConsultations';
import { usePatients } from '../features/patients/usePatients';
import type { Patient } from '../features/patients/PatientContext';
import type { Appointment } from '../types/consultation';
import styles from './AgendaPage.module.css';

interface AppointmentFormValues {
  patientId: string;
  startsAt: string;
  durationHours: string;
  reason: string;
}

interface AppointmentEditValues {
  startsAt: string;
  durationHours: string;
}

interface AppointmentFeedback {
  message: string;
  isError: boolean;
}

interface CompletionNotes {
  evolution: string;
  indications: string;
  observations: string;
  weightKg: string;
  heightCm: string;
  waistCm: string;
  measurementObservations: string;
}

function emptyAppointmentForm(): AppointmentFormValues {
  return {
    patientId: '',
    startsAt: '',
    durationHours: '1',
    reason: '',
  };
}

function toLocalDateTimeInput(value: string): string {
  const date = new Date(value);
  const datePart = [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-');
  const timePart = [
    String(date.getHours()).padStart(2, '0'),
    String(date.getMinutes()).padStart(2, '0'),
  ].join(':');
  return `${datePart}T${timePart}`;
}

function toDurationMinutes(durationHours: string): number {
  return Math.round(Number(durationHours) * 60);
}

function formatDateTime(value: string): string {
  return new Intl.DateTimeFormat('es-AR', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
}

function formatTimeRange(appointment: Appointment): string {
  const start = new Date(appointment.startsAt);
  const end = new Date(start.getTime() + appointment.durationMinutes * 60_000);
  const timeFormatter = new Intl.DateTimeFormat('es-AR', {
    hour: '2-digit',
    minute: '2-digit',
  });
  return `${timeFormatter.format(start)}–${timeFormatter.format(end)}`;
}

function formatDurationHours(durationMinutes: number): string {
  return String(durationMinutes / 60);
}

function getStatusLabel(status: Appointment['status']): string {
  if (status === 'attended') {
    return 'Atendido';
  }
  if (status === 'absent') {
    return 'Ausente';
  }
  if (status === 'cancelled') {
    return 'Cancelado';
  }
  return 'Reservado';
}

function getPatientProfile(patient: Patient | undefined): string {
  if (!patient) {
    return 'Paciente no disponible';
  }
  if (patient.isDatabaseRecord) {
    return patient.sex ? `Sexo · ${patient.sex}` : 'Paciente registrado';
  }
  if (patient.profileType === 'pediatric') {
    return `Pediátrico · ${patient.ageMonths} meses · ${patient.weightKg} kg`;
  }
  return `Adulto · ${patient.weightKg} kg · IMC ${patient.bmi.toFixed(1)}`;
}

function getAppointmentPriority(status: Appointment['status']): number {
  if (status === 'reserved') {
    return 0;
  }
  if (status === 'attended') {
    return 1;
  }
  return status === 'absent' ? 2 : 3;
}

export function AgendaPage() {
  const { patients } = usePatients();
  const {
    appointments,
    consultations,
    appointmentsLoadError,
    createAppointment,
    rescheduleAppointment,
    cancelAppointment,
    completeAppointment,
  } = useConsultations();
  const [newAppointment, setNewAppointment] = useState<AppointmentFormValues>(
    () => emptyAppointmentForm(),
  );
  const [newFeedback, setNewFeedback] = useState<AppointmentFeedback | null>(null);
  const [editValues, setEditValues] = useState<Record<string, AppointmentEditValues>>({});
  const [notesValues, setNotesValues] = useState<Record<string, CompletionNotes>>({});
  const [appointmentFeedback, setAppointmentFeedback] = useState<
    Record<string, AppointmentFeedback>
  >({});

  const appointmentsBySchedule = useMemo(
    () => [...appointments].sort((left, right) => {
      const priorityDifference = getAppointmentPriority(left.status)
        - getAppointmentPriority(right.status);
      if (priorityDifference !== 0) {
        return priorityDifference;
      }
      const dateDifference = new Date(left.startsAt).getTime()
        - new Date(right.startsAt).getTime();
      return left.status === 'reserved' ? dateDifference : -dateDifference;
    }),
    [appointments],
  );
  const consultationsById = useMemo(
    () => new Map(consultations.map((consultation) => [consultation.id, consultation] as const)),
    [consultations],
  );
  const patientsById = useMemo(
    () => new Map(patients.map((patient) => [patient.id, patient] as const)),
    [patients],
  );
  const reservedCount = appointments.filter((appointment) => appointment.status === 'reserved').length;
  const attendedCount = appointments.filter((appointment) => appointment.status === 'attended').length;
  const cancelledCount = appointments.filter((appointment) => appointment.status === 'cancelled').length;
  const absentCount = appointments.filter((appointment) => appointment.status === 'absent').length;

  function setFeedback(
    appointmentId: string,
    message: string,
    isError: boolean,
  ) {
    setAppointmentFeedback((currentFeedback) => ({
      ...currentFeedback,
      [appointmentId]: { message, isError },
    }));
  }

  async function handleCreateAppointment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!newAppointment.reason.trim()) {
      setNewFeedback({ message: 'Ingresa el motivo del turno.', isError: true });
      return;
    }

    const result = await createAppointment({
      patientId: newAppointment.patientId,
      startsAt: newAppointment.startsAt,
      durationMinutes: toDurationMinutes(newAppointment.durationHours),
      reason: newAppointment.reason.trim(),
    });
    if (!result.ok) {
      setNewFeedback({ message: result.message, isError: true });
      return;
    }

    setNewAppointment(emptyAppointmentForm());
    setNewFeedback({ message: 'Turno creado y vinculado a su consulta.', isError: false });
  }

  function getEditValues(appointment: Appointment): AppointmentEditValues {
    return editValues[appointment.id] ?? {
      startsAt: toLocalDateTimeInput(appointment.startsAt),
      durationHours: formatDurationHours(appointment.durationMinutes),
    };
  }

  function getNotesValues(appointment: Appointment): CompletionNotes {
    const savedValues = notesValues[appointment.id];
    if (savedValues) {
      return savedValues;
    }
    const consultation = consultationsById.get(appointment.consultationId);
    return {
      evolution: consultation?.evolution ?? '',
      indications: consultation?.indications ?? '',
      observations: consultation?.observations ?? '',
      weightKg: '',
      heightCm: '',
      waistCm: '',
      measurementObservations: '',
    };
  }

  function updateEditValue(
    appointment: Appointment,
    field: keyof AppointmentEditValues,
    value: string,
  ) {
    setEditValues((currentValues) => ({
      ...currentValues,
      [appointment.id]: {
        ...(currentValues[appointment.id] ?? {
          startsAt: toLocalDateTimeInput(appointment.startsAt),
          durationHours: formatDurationHours(appointment.durationMinutes),
        }),
        [field]: value,
      },
    }));
  }

  function updateNotesValue(
    appointment: Appointment,
    field: keyof CompletionNotes,
    value: string,
  ) {
    const consultation = consultationsById.get(appointment.consultationId);
    setNotesValues((currentValues) => ({
      ...currentValues,
      [appointment.id]: {
        ...(currentValues[appointment.id] ?? {
          evolution: consultation?.evolution ?? '',
          indications: consultation?.indications ?? '',
          observations: consultation?.observations ?? '',
          weightKg: '',
          heightCm: '',
          waistCm: '',
          measurementObservations: '',
        }),
        [field]: value,
      },
    }));
  }

  async function handleReschedule(
    event: FormEvent<HTMLFormElement>,
    appointment: Appointment,
  ) {
    event.preventDefault();
    const values = getEditValues(appointment);
    const result = await rescheduleAppointment({
      appointmentId: appointment.id,
      startsAt: values.startsAt,
      durationMinutes: toDurationMinutes(values.durationHours),
    });
    if (!result.ok) {
      setFeedback(appointment.id, result.message, true);
      return;
    }
    setFeedback(
      appointment.id,
      'Turno reprogramado; la fecha y hora de la consulta vinculada se actualizaron.',
      false,
    );
    setEditValues((currentValues) => {
      const nextValues = { ...currentValues };
      delete nextValues[appointment.id];
      return nextValues;
    });
  }

  async function handleCancel(appointment: Appointment) {
    const result = await cancelAppointment(appointment.id);
    setFeedback(
      appointment.id,
      result.ok ? 'Turno cancelado; el historial de consulta se conservó.' : result.message,
      !result.ok,
    );
  }

  async function handleComplete(
    event: FormEvent<HTMLFormElement>,
    appointment: Appointment,
  ) {
    event.preventDefault();
    const values = getNotesValues(appointment);
    const weightKg = values.weightKg.trim() ? Number(values.weightKg) : null;
    const heightCm = values.heightCm.trim() ? Number(values.heightCm) : null;
    const waistCm = values.waistCm.trim() ? Number(values.waistCm) : null;
    if ([weightKg, heightCm, waistCm].some((value) =>
      value !== null && (!Number.isFinite(value) || value < 0),
    )) {
      setFeedback(appointment.id, 'Revisa que peso, talla y cintura sean valores numéricos válidos.', true);
      return;
    }
    const hasBodyMeasurement = weightKg !== null || heightCm !== null || waistCm !== null;
    const result = await completeAppointment(appointment.id, {
      evolution: values.evolution,
      indications: values.indications,
      observations: values.observations,
      weightKg,
      heightCm,
      waistCm,
      measurementObservations: values.measurementObservations.trim()
        || (hasBodyMeasurement ? '' : 'No se midió'),
    });
    if (!result.ok) {
      setFeedback(appointment.id, result.message, true);
      return;
    }
    setFeedback(
      appointment.id,
      'Atención, consulta y medición guardadas. Si no se cargaron valores, quedó registrado “No se midió”.',
      false,
    );
  }

  return (
    <div className={styles.page}>
      <header className={styles.pageHeader}>
        <div>
          <Link className={styles.backLink} to="/">← Inicio</Link>
          <p className={styles.eyebrow}>Organización del consultorio</p>
          <h1>Agenda</h1>
          <p className={styles.lead}>
            Turnos conectados al historial de Consultas y al perfil de cada paciente.
          </p>
        </div>
        <Link className={styles.consultationsLink} to="/consultas">Ver consultas</Link>
      </header>

      <section aria-label="Resumen de turnos" className={styles.statusSummary}>
        <div className={`${styles.summaryItem} ${styles.reservedSummary}`}>
          <span className={styles.summaryValue}>{reservedCount}</span>
          <span>Reservados</span>
        </div>
        <div className={`${styles.summaryItem} ${styles.attendedSummary}`}>
          <span className={styles.summaryValue}>{attendedCount}</span>
          <span>Atendidos</span>
        </div>
        <div className={`${styles.summaryItem} ${styles.cancelledSummary}`}>
          <span className={styles.summaryValue}>{cancelledCount}</span>
          <span>Cancelados</span>
        </div>
        <div className={`${styles.summaryItem} ${styles.absentSummary}`}>
          <span className={styles.summaryValue}>{absentCount}</span>
          <span>Ausentes</span>
        </div>
      </section>

      <section aria-labelledby="create-appointment-title" className={styles.createPanel}>
        {appointmentsLoadError && (
          <p className={styles.errorMessage} role="alert">
            No se pudieron cargar los turnos de tu consultorio: {appointmentsLoadError}
          </p>
        )}
        <div className={styles.sectionHeading}>
          <div>
            <p className={styles.eyebrow}>Nuevo turno</p>
            <h2 id="create-appointment-title">Agendar paciente</h2>
          </div>
        </div>
        <form className={styles.createForm} onSubmit={handleCreateAppointment}>
          <div className={styles.field}>
            <label htmlFor="appointment-patient">Paciente *</label>
            <select
              id="appointment-patient"
              onChange={(event) => {
                setNewAppointment((current) => ({ ...current, patientId: event.target.value }));
                setNewFeedback(null);
              }}
              required
              value={newAppointment.patientId}
            >
              <option value="">Selecciona un paciente</option>
              {patients.map((patient) => (
                <option key={patient.id} value={patient.id}>
                  {patient.name} · ID {patient.id}
                </option>
              ))}
            </select>
          </div>
          <div className={styles.field}>
            <label htmlFor="appointment-start">Fecha y hora *</label>
            <input
              id="appointment-start"
              onChange={(event) => {
                setNewAppointment((current) => ({ ...current, startsAt: event.target.value }));
                setNewFeedback(null);
              }}
              required
              step="900"
              type="datetime-local"
              value={newAppointment.startsAt}
            />
          </div>
          <div className={styles.field}>
            <label htmlFor="appointment-duration">Duración (horas) *</label>
            <input
              id="appointment-duration"
              max="8"
              min="0.25"
              onChange={(event) => {
                setNewAppointment((current) => ({
                  ...current,
                  durationHours: event.target.value,
                }));
                setNewFeedback(null);
              }}
              required
              step="0.25"
              type="number"
              value={newAppointment.durationHours}
            />
            <span className={styles.fieldHint}>Ejemplos: 0,5 · 1 · 1,5 · 2 horas.</span>
          </div>
          <div className={styles.field}>
            <label htmlFor="appointment-reason">Motivo *</label>
            <input
              id="appointment-reason"
              onChange={(event) => {
                setNewAppointment((current) => ({ ...current, reason: event.target.value }));
                setNewFeedback(null);
              }}
              required
              value={newAppointment.reason}
            />
          </div>
          <div className={styles.createActions}>
            {newFeedback && (
              <p
                className={newFeedback.isError ? styles.errorMessage : styles.successMessage}
                role={newFeedback.isError ? 'alert' : 'status'}
              >
                {newFeedback.message}
              </p>
            )}
            <button className={styles.primaryButton} type="submit">Guardar turno</button>
          </div>
        </form>
        <p className={styles.emptyState}>
          Los turnos y sus consultas vinculadas se guardan en la base de datos de tu cuenta.
        </p>
      </section>

      <section aria-labelledby="appointments-title" className={styles.appointmentsSection}>
        <div className={styles.sectionHeading}>
          <div>
            <p className={styles.eyebrow}>Estado compartido</p>
            <h2 id="appointments-title">Turnos y consultas vinculadas</h2>
          </div>
          <span className={styles.appointmentCount}>{appointments.length} turnos</span>
        </div>

        {appointmentsBySchedule.length === 0 ? (
          <p className={styles.emptyState}>Todavía no hay turnos agendados.</p>
        ) : (
          <div className={styles.appointmentList}>
            {appointmentsBySchedule.map((appointment) => {
              const patient = patientsById.get(appointment.patientId);
              const consultation = consultationsById.get(appointment.consultationId);
              const feedback = appointmentFeedback[appointment.id];
              const editValuesForAppointment = getEditValues(appointment);
              const notesForAppointment = getNotesValues(appointment);
              return (
                <details
                  className={`${styles.appointmentCard} ${styles[appointment.status]}`}
                  key={appointment.id}
                >
                  <summary className={styles.appointmentSummary}>
                    <span className={styles.statusDot} aria-hidden="true" />
                    <span className={styles.appointmentMain}>
                      <strong>
                        {patient?.name ?? appointment.patientName ?? 'Paciente no disponible'}
                      </strong>
                      <span>
                        {formatDateTime(appointment.startsAt)} · {formatTimeRange(appointment)}
                        {' · '}{formatDurationHours(appointment.durationMinutes)} h
                      </span>
                      <span>
                        {consultation?.reason ?? appointment.reason ?? 'Motivo no disponible'}
                      </span>
                    </span>
                    <span className={`${styles.statusBadge} ${styles[appointment.status]}`}>
                      {getStatusLabel(appointment.status)}
                    </span>
                    <span aria-hidden="true" className={styles.expandMark}>+</span>
                  </summary>

                  <div className={styles.appointmentDetails}>
                    <div className={styles.patientDetails}>
                      <span>{getPatientProfile(patient)}</span>
                      <span>ID paciente: {appointment.patientId}</span>
                      <span>ID turno: {appointment.id}</span>
                      {appointment.consultationId && (
                        <span>ID consulta: {appointment.consultationId}</span>
                      )}
                    </div>

                    <div className={styles.integrationStatus}>
                      <span>Google Calendar: {appointment.calendarSyncStatus === 'synced'
                        ? 'Sincronizado'
                        : appointment.calendarSyncStatus === 'failed'
                          ? 'Error de sincronización'
                          : appointment.calendarSyncStatus === 'sync_pending'
                            ? 'Pendiente de sincronizar'
                          : 'Sin sincronizar'}
                      </span>
                      <span>Recordatorio: {appointment.reminderStatus === 'sent'
                        ? 'Enviado'
                        : appointment.reminderStatus === 'scheduled'
                          ? 'Programado'
                          : appointment.reminderStatus === 'cancelled'
                            ? 'Cancelado'
                            : appointment.reminderStatus === 'failed'
                              ? 'Error'
                              : 'No programado'}
                        {appointment.reminderChannel ? ` · ${appointment.reminderChannel}` : ''}
                      </span>
                    </div>

                    {appointment.status === 'reserved' && (
                        <>
                        <form
                          className={styles.inlineForm}
                          onSubmit={(event) => handleReschedule(event, appointment)}
                        >
                          <h3>Reprogramar turno</h3>
                          <div className={styles.fieldGrid}>
                            <div className={styles.field}>
                              <label htmlFor={`reschedule-date-${appointment.id}`}>Nueva fecha y hora</label>
                              <input
                                id={`reschedule-date-${appointment.id}`}
                                min={toLocalDateTimeInput(new Date().toISOString())}
                                onChange={(event) => updateEditValue(
                                  appointment,
                                  'startsAt',
                                  event.target.value,
                                )}
                                required
                                step="900"
                                type="datetime-local"
                                value={editValuesForAppointment.startsAt}
                              />
                            </div>
                            <div className={styles.field}>
                              <label htmlFor={`reschedule-duration-${appointment.id}`}>
                                Duración (horas)
                              </label>
                              <input
                                id={`reschedule-duration-${appointment.id}`}
                                max="8"
                                min="0.25"
                                onChange={(event) => updateEditValue(
                                  appointment,
                                  'durationHours',
                                  event.target.value,
                                )}
                                required
                                step="0.25"
                                type="number"
                                value={editValuesForAppointment.durationHours}
                              />
                            </div>
                          </div>
                          <button className={styles.secondaryButton} type="submit">
                            Guardar reprogramación
                          </button>
                        </form>

                        <form
                          className={styles.inlineForm}
                          onSubmit={(event) => handleComplete(event, appointment)}
                        >
                          <h3>Marcar como atendido</h3>
                          <div className={styles.fieldGrid}>
                            <div className={styles.field}>
                              <label htmlFor={`evolution-${appointment.id}`}>Evolución</label>
                              <textarea
                                id={`evolution-${appointment.id}`}
                                onChange={(event) => updateNotesValue(
                                  appointment,
                                  'evolution',
                                  event.target.value,
                                )}
                                rows={2}
                                value={notesForAppointment.evolution}
                              />
                            </div>
                            <div className={styles.field}>
                              <label htmlFor={`indications-${appointment.id}`}>Indicaciones</label>
                              <textarea
                                id={`indications-${appointment.id}`}
                                onChange={(event) => updateNotesValue(
                                  appointment,
                                  'indications',
                                  event.target.value,
                                )}
                                rows={2}
                                value={notesForAppointment.indications}
                              />
                            </div>
                          </div>
                          <div className={styles.field}>
                            <label htmlFor={`observations-${appointment.id}`}>Observaciones</label>
                            <textarea
                              id={`observations-${appointment.id}`}
                              onChange={(event) => updateNotesValue(
                                appointment,
                                'observations',
                                event.target.value,
                              )}
                              rows={2}
                              value={notesForAppointment.observations}
                            />
                          </div>
                          <fieldset className={styles.measurementFields}>
                            <legend>Medición de esta atención (opcional)</legend>
                            <div className={styles.fieldGrid}>
                              <div className={styles.field}>
                                <label htmlFor={`weight-${appointment.id}`}>Peso (kg)</label>
                                <input
                                  id={`weight-${appointment.id}`}
                                  min="0"
                                  onChange={(event) => updateNotesValue(
                                    appointment,
                                    'weightKg',
                                    event.target.value,
                                  )}
                                  step="0.01"
                                  type="number"
                                  value={notesForAppointment.weightKg}
                                />
                              </div>
                              <div className={styles.field}>
                                <label htmlFor={`height-${appointment.id}`}>Talla (cm)</label>
                                <input
                                  id={`height-${appointment.id}`}
                                  min="0"
                                  onChange={(event) => updateNotesValue(
                                    appointment,
                                    'heightCm',
                                    event.target.value,
                                  )}
                                  step="0.1"
                                  type="number"
                                  value={notesForAppointment.heightCm}
                                />
                              </div>
                              <div className={styles.field}>
                                <label htmlFor={`waist-${appointment.id}`}>Cintura (cm)</label>
                                <input
                                  id={`waist-${appointment.id}`}
                                  min="0"
                                  onChange={(event) => updateNotesValue(
                                    appointment,
                                    'waistCm',
                                    event.target.value,
                                  )}
                                  step="0.1"
                                  type="number"
                                  value={notesForAppointment.waistCm}
                                />
                              </div>
                            </div>
                            <div className={styles.field}>
                              <label htmlFor={`measurement-observations-${appointment.id}`}>
                                Observaciones de medición
                              </label>
                              <textarea
                                id={`measurement-observations-${appointment.id}`}
                                onChange={(event) => updateNotesValue(
                                  appointment,
                                  'measurementObservations',
                                  event.target.value,
                                )}
                                placeholder="Si no se midió, puedes indicar el motivo."
                                rows={2}
                                value={notesForAppointment.measurementObservations}
                              />
                            </div>
                            <p className={styles.fieldHint}>
                              El IMC se calcula al guardar cuando se ingresan peso y talla.
                              Si dejas los tres valores vacíos, se registra “No se midió”.
                            </p>
                          </fieldset>
                          <button className={styles.primaryButton} type="submit">
                            Confirmar atención
                          </button>
                        </form>

                        <button
                          className={styles.cancelButton}
                          onClick={() => handleCancel(appointment)}
                          type="button"
                        >
                          Cancelar turno
                        </button>
                        </>
                    )}

                    {feedback && (
                      <p
                        className={feedback.isError ? styles.errorMessage : styles.successMessage}
                        role={feedback.isError ? 'alert' : 'status'}
                      >
                        {feedback.message}
                      </p>
                    )}
                  </div>
                </details>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
