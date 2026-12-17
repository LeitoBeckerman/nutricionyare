import { useEffect, useState } from 'react';
import { getPatientAttentions } from './clinicalRecordService';
import type { PatientAttentionRecord } from './clinicalRecordService';
import { getErrorMessage } from '../../utils/getErrorMessage';
import styles from './ClinicalRecordsPanel.module.css';

interface ClinicalRecordsPanelProps {
  patientId: string | null;
}

function toDateInputValue(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function localDateBoundary(value: string, endOfDay = false): string {
  const date = new Date(`${value}T00:00:00`);
  if (endOfDay) date.setHours(23, 59, 59, 999);
  return date.toISOString();
}

function initialFromDate(): string {
  const date = new Date();
  date.setDate(date.getDate() - 30);
  return toDateInputValue(date);
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat('es-AR', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
}

export function ClinicalRecordsPanel({ patientId }: ClinicalRecordsPanelProps) {
  const hasSession = Boolean(window.sessionStorage.getItem('nutriquenta_session'));
  const isPersistedPatient = Boolean(patientId && /^\d+$/.test(patientId) && hasSession);
  const [from, setFrom] = useState(initialFromDate);
  const [to, setTo] = useState(() => toDateInputValue(new Date()));
  const [requestState, setRequestState] = useState<{
    key: string;
    loading: boolean;
    error: string;
    attentions: PatientAttentionRecord[];
  }>({ key: '', loading: false, error: '', attentions: [] });
  const requestKey = `${patientId ?? ''}:${from}:${to}`;

  useEffect(() => {
    if (!isPersistedPatient || !patientId) {
      return;
    }
    if (!from || !to || from > to) return;

    let active = true;
    void Promise.resolve().then(async () => {
      if (!active) return;
      setRequestState({ key: requestKey, loading: true, error: '', attentions: [] });
      try {
        const attentions = await getPatientAttentions(
          patientId,
          localDateBoundary(from),
          localDateBoundary(to, true),
        );
        if (active) {
          setRequestState({ key: requestKey, loading: false, error: '', attentions });
        }
      } catch (requestError: unknown) {
        if (active) {
          setRequestState({
            key: requestKey,
            loading: false,
            error: getErrorMessage(requestError),
            attentions: [],
          });
        }
      }
    });

    return () => {
      active = false;
    };
  }, [from, isPersistedPatient, patientId, requestKey, to]);

  if (!patientId) return null;

  const rangeIsInvalid = !from || !to || from > to;
  const attentions = requestState.key === requestKey ? requestState.attentions : [];
  const loading = requestState.key === requestKey && requestState.loading;
  const error = requestState.key === requestKey ? requestState.error : '';
  return (
    <section aria-label="Atenciones realizadas" className={styles.panel}>
      <div className={styles.heading}>
        <div>
          <p className={styles.eyebrow}>Seguimiento</p>
          <h2>Atenciones realizadas</h2>
        </div>
        <span className={styles.count}>{isPersistedPatient ? attentions.length : 0} atenciones</span>
      </div>

      <div className={styles.filters}>
        <label>
          Desde
          <input
            aria-label="Desde"
            onChange={(event) => setFrom(event.target.value)}
            type="date"
            value={from}
          />
        </label>
        <label>
          Hasta
          <input
            aria-label="Hasta"
            onChange={(event) => setTo(event.target.value)}
            type="date"
            value={to}
          />
        </label>
      </div>

      {!isPersistedPatient && (
        <p className={styles.stateMessage}>Las atenciones se muestran para pacientes cargados en la base de datos.</p>
      )}
      {rangeIsInvalid && <p className={styles.stateMessage} role="alert">La fecha inicial debe ser anterior o igual a la fecha final.</p>}
      {!rangeIsInvalid && isPersistedPatient && loading && <p className={styles.stateMessage} role="status">Cargando atenciones…</p>}
      {!rangeIsInvalid && isPersistedPatient && error && <p className={styles.error} role="alert">No se pudieron cargar las atenciones: {error}</p>}
      {!rangeIsInvalid && !loading && !error && isPersistedPatient && attentions.length === 0 && (
        <p className={styles.stateMessage}>No hay atenciones registradas en el período seleccionado.</p>
      )}

      {!rangeIsInvalid && isPersistedPatient && !loading && !error && attentions.length > 0 && (
        <ul className={styles.records}>
          {attentions.map((attention) => (
            <li className={styles.record} key={attention.id}>
              <div className={styles.recordHeading}>
                <time dateTime={attention.attendedAt}>{formatDate(attention.attendedAt)}</time>
                {attention.durationMinutes !== null && <span>{attention.durationMinutes} min</span>}
              </div>
              <dl className={styles.clinicalDetails}>
                <div><dt>Motivo</dt><dd>{attention.reason || 'Sin registrar'}</dd></div>
                <div><dt>Resumen clínico</dt><dd>{attention.clinicalSummary || 'Sin registrar'}</dd></div>
                <div><dt>Evolución</dt><dd>{attention.evolution || 'Sin registrar'}</dd></div>
                <div><dt>Indicaciones</dt><dd>{attention.indications || 'Sin registrar'}</dd></div>
                <div><dt>Observaciones</dt><dd>{attention.observations || 'Sin registrar'}</dd></div>
              </dl>
              <div className={styles.measurement}>
                <strong>Mediciones</strong>
                {attention.measurement ? (
                  <>
                    <span>
                      Peso: {attention.measurement.weightKg === null ? 'No registrado' : `${attention.measurement.weightKg} kg`}
                      {' · '}Talla: {attention.measurement.heightCm === null ? 'No registrada' : `${attention.measurement.heightCm} cm`}
                      {' · '}IMC: {attention.measurement.bmi === null ? 'No calculado' : attention.measurement.bmi.toFixed(1)}
                      {' · '}Cintura: {attention.measurement.waistCm === null ? 'No registrada' : `${attention.measurement.waistCm} cm`}
                    </span>
                    {attention.measurement.observations && <span>{attention.measurement.observations}</span>}
                  </>
                ) : (
                  <span>No se registraron mediciones para esta atención.</span>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
