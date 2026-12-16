import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { usePatients } from '../features/patients/usePatients';
import { useConsultations } from '../features/consultations/useConsultations';
import { ClinicalRecordsPanel } from '../features/health/ClinicalRecordsPanel';
import type { ConsultationStatus } from '../types/consultation';
import styles from './ConsultasPage.module.css';

interface ConsultationFormValues {
  startsAt: string;
  durationMinutes: string;
  reason: string;
  clinicalSummary: string;
  evolution: string;
  indications: string;
  observations: string;
  status: ConsultationStatus;
}

function emptyForm(): ConsultationFormValues {
  return {
    startsAt: '',
    durationMinutes: '60',
    reason: '',
    clinicalSummary: '',
    evolution: '',
    indications: '',
    observations: '',
    status: 'completed',
  };
}

function isFuture(value: string): boolean {
  return value !== '' && new Date(value).getTime() > Date.now();
}

function getOptionalDni(patient: ReturnType<typeof usePatients>['patients'][number]): string {
  return 'dni' in patient && typeof patient.dni === 'string' ? patient.dni : '';
}

function getPatientSearchText(patient: ReturnType<typeof usePatients>['patients'][number]): string {
  return `${patient.id} ${patient.name} ${getOptionalDni(patient)}`.toLocaleLowerCase();
}

function formatDateTime(value: string): string {
  return new Intl.DateTimeFormat('es-AR', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
}

function formatTimeRange(startsAt: string, durationMinutes: number): string {
  const start = new Date(startsAt);
  const end = new Date(start.getTime() + durationMinutes * 60_000);
  const timeFormatter = new Intl.DateTimeFormat('es-AR', {
    hour: '2-digit',
    minute: '2-digit',
  });
  return `${timeFormatter.format(start)}–${timeFormatter.format(end)} · ${durationMinutes} min`;
}

function getStatusLabel(status: ConsultationStatus): string {
  if (status === 'completed') {
    return 'Realizada';
  }
  if (status === 'reserved') {
    return 'Turno reservado';
  }
  return 'Cancelada';
}

function getProfileDescription(
  patient: ReturnType<typeof usePatients>['patients'][number],
): string[] {
  if (patient.profileType === 'pediatric') {
    return [
      `Perfil pediátrico · ${patient.ageMonths} meses`,
      `Talla ${patient.heightCm} cm · Peso ${patient.weightKg} kg`,
      `Lactancia / fórmula: ${patient.feeding || 'Sin registrar'}`,
      `Seguridad alimentaria: ${patient.safetyGuidance || 'Sin pautas registradas'}`,
    ];
  }

  return [
    'Perfil adulto',
    `Talla ${patient.heightCm} cm · Peso ${patient.weightKg} kg · IMC ${patient.bmi.toFixed(1)}`,
    `Grasa corporal: ${patient.bodyFatPercent === null ? 'Sin registrar' : `${patient.bodyFatPercent}%`}`,
    `Patologías: ${patient.pathologies || 'Sin registrar'}`,
  ];
}

export function ConsultasPage() {
  const { patients } = usePatients();
  const { consultations, appointments, createConsultation } = useConsultations();
  const [patientSearch, setPatientSearch] = useState('');
  const [selectedPatientId, setSelectedPatientId] = useState('');
  const [form, setForm] = useState<ConsultationFormValues>(() => emptyForm());
  const [feedback, setFeedback] = useState('');
  const [feedbackIsError, setFeedbackIsError] = useState(false);

  const selectedPatient = patients.find((patient) => patient.id === selectedPatientId);
  const filteredPatients = useMemo(() => {
    const query = patientSearch.trim().toLocaleLowerCase();
    return patients.filter((patient) => getPatientSearchText(patient).includes(query));
  }, [patientSearch, patients]);
  const visiblePatients = selectedPatient && !filteredPatients.some(
    (patient) => patient.id === selectedPatient.id,
  )
    ? [selectedPatient, ...filteredPatients]
    : filteredPatients;

  const patientHistory = useMemo(
    () => consultations
      .filter((consultation) => consultation.patientId === selectedPatientId)
      .sort((left, right) => new Date(right.startsAt).getTime() - new Date(left.startsAt).getTime()),
    [consultations, selectedPatientId],
  );
  const appointmentsById = useMemo(
    () => new Map(appointments.map((appointment) => [appointment.id, appointment] as const)),
    [appointments],
  );
  const futureAppointment = isFuture(form.startsAt);

  function updateField(
    field: Exclude<keyof ConsultationFormValues, 'status' | 'startsAt'>,
    value: string,
  ) {
    setForm((currentForm) => ({ ...currentForm, [field]: value }));
    setFeedback('');
  }

  function updateStartTime(value: string) {
    setForm((currentForm) => ({
      ...currentForm,
      startsAt: value,
      status: isFuture(value) ? 'reserved' : 'completed',
    }));
    setFeedback('');
  }

  function updateStatus(value: string) {
    if (value === 'completed' || value === 'cancelled' || value === 'reserved') {
      setForm((currentForm) => ({ ...currentForm, status: value }));
      setFeedback('');
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedPatient) {
      setFeedback('Selecciona un paciente antes de guardar la consulta.');
      setFeedbackIsError(true);
      return;
    }

    const textFields = [
      form.reason,
      form.clinicalSummary,
      form.evolution,
      form.indications,
      form.observations,
    ];
    if (textFields.some((value) => !value.trim())) {
      setFeedback('Completa todos los campos clínicos requeridos.');
      setFeedbackIsError(true);
      return;
    }

    const result = await createConsultation({
      patientId: selectedPatient.id,
      startsAt: form.startsAt,
      durationMinutes: Number(form.durationMinutes),
      reason: form.reason.trim(),
      clinicalSummary: form.clinicalSummary.trim(),
      evolution: form.evolution.trim(),
      indications: form.indications.trim(),
      observations: form.observations.trim(),
      status: futureAppointment ? 'reserved' : form.status,
    });

    if (!result.ok) {
      setFeedback(result.message);
      setFeedbackIsError(true);
      return;
    }

    setForm(emptyForm());
    setFeedback(
      result.appointment
        ? result.appointment.status === 'reserved'
          ? 'Consulta registrada y turno reservado en la agenda compartida.'
          : 'Consulta registrada también en la agenda.'
        : 'Consulta registrada en el historial del paciente.',
    );
    setFeedbackIsError(false);
  }

  function handlePatientChange(patientId: string) {
    setSelectedPatientId(patientId);
    setFeedback('');
  }

  return (
    <div className={styles.page}>
      <header className={styles.pageHeader}>
        <div>
          <Link className={styles.backLink} to="/">← Inicio</Link>
          <p className={styles.eyebrow}>Atención e historial</p>
          <h1>Consultas</h1>
          <p className={styles.lead}>
            Registra la evolución y mantén cada encuentro vinculado a su paciente.
          </p>
        </div>
      </header>

      <section aria-labelledby="patient-selection-title" className={styles.patientPanel}>
        <div className={styles.sectionHeading}>
          <div>
            <p className={styles.eyebrow}>Ficha clínica</p>
            <h2 id="patient-selection-title">Seleccionar paciente</h2>
          </div>
          <span className={styles.patientCount}>{patients.length} pacientes</span>
        </div>
        <div className={styles.patientControls}>
          <div className={styles.field}>
            <label htmlFor="patient-search">Buscar por nombre, ID o DNI</label>
            <input
              autoComplete="off"
              id="patient-search"
              onChange={(event) => setPatientSearch(event.target.value)}
              placeholder="Escribe nombre, ID o DNI"
              type="search"
              value={patientSearch}
            />
            <span className={styles.fieldHint}>La búsqueda por DNI queda lista para cuando ese dato esté disponible en el perfil.</span>
          </div>
          <div className={styles.field}>
            <label htmlFor="selected-patient">Paciente *</label>
            <select
              id="selected-patient"
              onChange={(event) => handlePatientChange(event.target.value)}
              required
              value={selectedPatientId}
            >
              <option value="">Selecciona un paciente</option>
              {visiblePatients.map((patient) => (
                <option key={patient.id} value={patient.id}>
                  {patient.name} · ID {patient.id}{getOptionalDni(patient) ? ` · DNI ${getOptionalDni(patient)}` : ''}
                </option>
              ))}
            </select>
          </div>
        </div>

        {selectedPatient ? (
          <div aria-label="Datos del paciente seleccionado" className={styles.patientContext}>
            <div className={styles.patientIdentity}>
              <span aria-hidden="true" className={styles.patientAvatar}>
                {selectedPatient.profileType === 'pediatric' ? 'P' : 'A'}
              </span>
              <div>
                <h3>{selectedPatient.name}</h3>
                <p>ID {selectedPatient.id}{getOptionalDni(selectedPatient) ? ` · DNI ${getOptionalDni(selectedPatient)}` : ''}</p>
              </div>
            </div>
            <div className={styles.profileDetails}>
              {getProfileDescription(selectedPatient).map((detail) => (
                <p key={detail}>{detail}</p>
              ))}
            </div>
          </div>
        ) : (
          <p className={styles.selectionHint}>Selecciona un perfil para ver su contexto y su historial.</p>
        )}
      </section>

      <ClinicalRecordsPanel patientId={selectedPatient?.id ?? null} />

      <div className={styles.contentGrid}>
        <section aria-label="Historial de consultas" className={styles.historyPanel}>
          <div className={styles.sectionHeading}>
            <div>
              <p className={styles.eyebrow}>Seguimiento</p>
              <h2>Historial cronológico</h2>
            </div>
            {selectedPatient && (
              <span className={styles.patientCount}>{patientHistory.length} registros</span>
            )}
          </div>

          {!selectedPatient ? (
            <p className={styles.emptyState}>Elige un paciente para consultar su historial.</p>
          ) : patientHistory.length === 0 ? (
            <p className={styles.emptyState}>Todavía no hay consultas registradas para este paciente.</p>
          ) : (
            <div className={styles.historyList}>
              {patientHistory.map((consultation) => {
                const appointment = consultation.appointmentId
                  ? appointmentsById.get(consultation.appointmentId)
                  : undefined;
                return (
                  <details
                    className={`${styles.historyItem} ${styles[consultation.status]}`}
                    key={consultation.id}
                  >
                    <summary>
                      <span className={styles.historyDate}>
                        <time dateTime={consultation.startsAt}>
                          {formatDateTime(consultation.startsAt)}
                        </time>
                        <strong>{consultation.reason}</strong>
                      </span>
                      <span className={`${styles.statusBadge} ${styles[consultation.status]}`}>
                        {getStatusLabel(consultation.status)}
                      </span>
                    </summary>
                    <div className={styles.historyDetail}>
                      {appointment && (
                        <p className={styles.appointmentInfo}>
                          Turno vinculado · {formatTimeRange(
                            appointment.startsAt,
                            appointment.durationMinutes,
                          )}
                        </p>
                      )}
                      <p><strong>Resumen clínico:</strong> {consultation.clinicalSummary || 'Sin registrar.'}</p>
                      <p><strong>Evolución:</strong> {consultation.evolution || 'Sin registrar.'}</p>
                      <p><strong>Indicaciones:</strong> {consultation.indications || 'Sin registrar.'}</p>
                      <p><strong>Observaciones:</strong> {consultation.observations || 'Sin registrar.'}</p>
                      <span className={styles.recordId}>Consulta {consultation.id}</span>
                    </div>
                  </details>
                );
              })}
            </div>
          )}
        </section>

        <section aria-labelledby="new-consultation-title" className={styles.formPanel}>
          <div className={styles.sectionHeading}>
            <div>
              <p className={styles.eyebrow}>Nuevo registro</p>
              <h2 id="new-consultation-title">Registrar consulta</h2>
            </div>
          </div>

          <form className={styles.consultationForm} onSubmit={handleSubmit}>
            <div className={styles.fieldGrid}>
              <div className={styles.field}>
                <label htmlFor="consultation-datetime">Fecha y hora *</label>
                <input
                  id="consultation-datetime"
                  onChange={(event) => updateStartTime(event.target.value)}
                  required
                  step="900"
                  type="datetime-local"
                  value={form.startsAt}
                />
              </div>
              <div className={styles.field}>
                <label htmlFor="consultation-duration">Duración del turno (minutos) *</label>
                <input
                  id="consultation-duration"
                  max="480"
                  min="15"
                  onChange={(event) => updateField('durationMinutes', event.target.value)}
                  required
                  step="15"
                  type="number"
                  value={form.durationMinutes}
                />
              </div>
            </div>

            <div className={styles.field}>
              <label htmlFor="consultation-reason">Motivo *</label>
              <input
                id="consultation-reason"
                onChange={(event) => updateField('reason', event.target.value)}
                required
                value={form.reason}
              />
            </div>

            <div className={styles.field}>
              <label htmlFor="consultation-summary">Resumen clínico *</label>
              <textarea
                id="consultation-summary"
                onChange={(event) => updateField('clinicalSummary', event.target.value)}
                required
                rows={3}
                value={form.clinicalSummary}
              />
            </div>

            <div className={styles.field}>
              <label htmlFor="consultation-evolution">Evolución *</label>
              <textarea
                id="consultation-evolution"
                onChange={(event) => updateField('evolution', event.target.value)}
                required
                rows={3}
                value={form.evolution}
              />
            </div>

            <div className={styles.field}>
              <label htmlFor="consultation-indications">Indicaciones *</label>
              <textarea
                id="consultation-indications"
                onChange={(event) => updateField('indications', event.target.value)}
                required
                rows={3}
                value={form.indications}
              />
            </div>

            <div className={styles.field}>
              <label htmlFor="consultation-observations">Observaciones *</label>
              <textarea
                id="consultation-observations"
                onChange={(event) => updateField('observations', event.target.value)}
                required
                rows={3}
                value={form.observations}
              />
            </div>

            <div className={styles.field}>
              <label htmlFor="consultation-status">Estado *</label>
              <select
                id="consultation-status"
                onChange={(event) => updateStatus(event.target.value)}
                required
                value={futureAppointment ? 'reserved' : form.status}
              >
                {futureAppointment ? (
                  <option value="reserved">Reservada · se creará un turno vinculado</option>
                ) : (
                  <>
                    <option value="completed">Realizada</option>
                    <option value="cancelled">Cancelada</option>
                  </>
                )}
              </select>
              {futureAppointment && (
                <span className={styles.fieldHint}>
                  Las consultas futuras se registran como turno reservado.
                </span>
              )}
            </div>

            <div aria-live="polite" className={styles.formFooter}>
              {feedback && (
                <p className={feedbackIsError ? styles.errorMessage : styles.successMessage} role={feedbackIsError ? 'alert' : 'status'}>
                  {feedback}
                </p>
              )}
              <button className={styles.submitButton} disabled={!selectedPatient} type="submit">
                Guardar consulta
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
