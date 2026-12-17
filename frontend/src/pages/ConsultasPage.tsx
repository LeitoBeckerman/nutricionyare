import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { usePatients } from '../features/patients/usePatients';
import { useConsultations } from '../features/consultations/useConsultations';
import { ClinicalRecordsPanel } from '../features/health/ClinicalRecordsPanel';
import styles from './ConsultasPage.module.css';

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

function getStatusLabel(status: string): string {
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
  const { consultations, appointments } = useConsultations();
  const [patientSearch, setPatientSearch] = useState('');
  const [selectedPatientId, setSelectedPatientId] = useState('');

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
  function handlePatientChange(patientId: string) {
    setSelectedPatientId(patientId);
  }

  return (
    <div className={styles.page}>
      <header className={styles.pageHeader}>
        <div>
          <Link className={styles.backLink} to="/">← Inicio</Link>
          <p className={styles.eyebrow}>Atención e historial</p>
          <h1>Consultas</h1>
          <p className={styles.lead}>
            Consulta las atenciones y mediciones registradas para cada paciente.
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
    </div>
  );
}
