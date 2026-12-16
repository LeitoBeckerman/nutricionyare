import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import {
  createAntecedent,
  createMeasurement,
  getAntecedents,
  getMeasurements,
} from './clinicalRecordService';
import type { AntecedentRecord, MeasurementRecord } from './clinicalRecordService';
import { getErrorMessage } from '../../utils/getErrorMessage';
import styles from './ClinicalRecordsPanel.module.css';

interface ClinicalRecordsPanelProps {
  patientId: string | null;
}

function today(): string {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function ClinicalRecordsPanel({ patientId }: ClinicalRecordsPanelProps) {
  const hasSession = Boolean(window.sessionStorage.getItem('nutriquenta_session'));
  const isPersistedPatient = Boolean(patientId && /^\d+$/.test(patientId) && hasSession);
  const [measurements, setMeasurements] = useState<MeasurementRecord[]>([]);
  const [antecedents, setAntecedents] = useState<AntecedentRecord[]>([]);
  const [measuredAt, setMeasuredAt] = useState(today);
  const [weightKg, setWeightKg] = useState('');
  const [heightCm, setHeightCm] = useState('');
  const [waistCm, setWaistCm] = useState('');
  const [measurementNotes, setMeasurementNotes] = useState('');
  const [type, setType] = useState('antecedente_medico');
  const [description, setDescription] = useState('');
  const [recordedAt, setRecordedAt] = useState(today);
  const [antecedentNotes, setAntecedentNotes] = useState('');
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    if (!isPersistedPatient || !patientId) return;
    let active = true;
    Promise.all([getMeasurements(patientId), getAntecedents(patientId)])
      .then(([measurementRecords, antecedentRecords]) => {
        if (!active) return;
        setMeasurements(measurementRecords);
        setAntecedents(antecedentRecords);
        setFeedback('');
      })
      .catch((error: unknown) => {
        if (active) setFeedback(getErrorMessage(error));
      });
    return () => {
      active = false;
    };
  }, [isPersistedPatient, patientId]);

  if (!isPersistedPatient || !patientId) return null;
  const persistedPatientId = patientId;

  async function submitMeasurement(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      await createMeasurement(persistedPatientId, {
        measuredAt: new Date(`${measuredAt}T12:00:00`).toISOString(),
        ...(weightKg ? { weightKg: Number(weightKg) } : {}),
        ...(heightCm ? { heightCm: Number(heightCm) } : {}),
        ...(waistCm ? { waistCm: Number(waistCm) } : {}),
        observations: measurementNotes.trim(),
      });
      setMeasurements(await getMeasurements(persistedPatientId));
      setWeightKg('');
      setHeightCm('');
      setWaistCm('');
      setMeasurementNotes('');
      setFeedback('Medición guardada en la ficha clínica.');
    } catch (error) {
      setFeedback(`No se pudo guardar la medición: ${getErrorMessage(error)}`);
    }
  }

  async function submitAntecedent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      await createAntecedent(persistedPatientId, {
        type,
        description: description.trim(),
        recordedAt,
        observations: antecedentNotes.trim(),
      });
      setAntecedents(await getAntecedents(persistedPatientId));
      setDescription('');
      setAntecedentNotes('');
      setFeedback('Antecedente guardado en la ficha clínica.');
    } catch (error) {
      setFeedback(`No se pudo guardar el antecedente: ${getErrorMessage(error)}`);
    }
  }

  const dateFormat = new Intl.DateTimeFormat('es-AR', { dateStyle: 'medium' });
  return (
    <section aria-label="Mediciones y antecedentes" className={styles.panel}>
      <h2>Seguimiento clínico</h2>
      {feedback && <p className={styles.feedback} role="status">{feedback}</p>}
      <div className={styles.columns}>
        <div>
          <h3>Mediciones</h3>
          <form className={styles.form} onSubmit={submitMeasurement}>
            <label>
              Fecha
              <input onChange={(event) => setMeasuredAt(event.target.value)} required type="date" value={measuredAt} />
            </label>
            <label>
              Peso (kg)
              <input min="0" onChange={(event) => setWeightKg(event.target.value)} step="0.01" type="number" value={weightKg} />
            </label>
            <label>
              Talla (cm)
              <input min="0" onChange={(event) => setHeightCm(event.target.value)} step="0.1" type="number" value={heightCm} />
            </label>
            <label>
              Cintura (cm)
              <input min="0" onChange={(event) => setWaistCm(event.target.value)} step="0.1" type="number" value={waistCm} />
            </label>
            <label>
              Observaciones
              <textarea onChange={(event) => setMeasurementNotes(event.target.value)} value={measurementNotes} />
            </label>
            <button type="submit">Guardar medición</button>
          </form>
          <ul className={styles.records}>
            {measurements.map((record) => (
              <li key={record.id}>
                <strong>{dateFormat.format(new Date(record.measuredAt))}</strong>
                <p>
                  {record.weightKg === null ? 'Peso sin registrar' : `${record.weightKg} kg`}
                  {' · '}
                  {record.heightCm === null ? 'Talla sin registrar' : `${record.heightCm} cm`}
                  {record.bmi === null ? '' : ` · IMC ${record.bmi.toFixed(1)}`}
                </p>
                {record.observations && <p>{record.observations}</p>}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3>Antecedentes</h3>
          <form className={styles.form} onSubmit={submitAntecedent}>
            <label>
              Tipo
              <select onChange={(event) => setType(event.target.value)} value={type}>
                <option value="antecedente_medico">Antecedente médico</option>
                <option value="alergia">Alergia</option>
                <option value="intolerancia">Intolerancia</option>
                <option value="medicacion">Medicación</option>
                <option value="otro">Otro</option>
              </select>
            </label>
            <label>
              Descripción
              <input onChange={(event) => setDescription(event.target.value)} required value={description} />
            </label>
            <label>
              Fecha de registro
              <input onChange={(event) => setRecordedAt(event.target.value)} required type="date" value={recordedAt} />
            </label>
            <label>
              Observaciones
              <textarea onChange={(event) => setAntecedentNotes(event.target.value)} value={antecedentNotes} />
            </label>
            <button type="submit">Guardar antecedente</button>
          </form>
          <ul className={styles.records}>
            {antecedents.map((record) => (
              <li key={record.id}>
                <strong>{record.type.replaceAll('_', ' ')}</strong>
                <p>{record.description}</p>
                <time dateTime={record.recordedAt}>{dateFormat.format(new Date(`${record.recordedAt}T12:00:00`))}</time>
                {record.observations && <p>{record.observations}</p>}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
