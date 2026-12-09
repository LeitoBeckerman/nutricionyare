import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import type {
  Patient,
  PatientInput,
  PatientProfileType,
} from '../features/patients/PatientContext';
import { usePatients } from '../features/patients/usePatients';
import styles from './PacientesPage.module.css';

interface PatientFormValues {
  name: string;
  profileType: PatientProfileType;
  ageMonths: string;
  heightCm: string;
  weightKg: string;
  feeding: string;
  safetyGuidance: string;
  observations: string;
  bodyFatPercent: string;
  labAnalysis: string;
  dietEvolution: string;
  pathologies: string;
  sportsNutrition: string;
}

function emptyForm(profileType: PatientProfileType = 'pediatric'): PatientFormValues {
  return {
    name: '',
    profileType,
    ageMonths: '',
    heightCm: '',
    weightKg: '',
    feeding: '',
    safetyGuidance: '',
    observations: '',
    bodyFatPercent: '',
    labAnalysis: '',
    dietEvolution: '',
    pathologies: '',
    sportsNutrition: '',
  };
}

function patientToForm(patient: Patient): PatientFormValues {
  const form = emptyForm(patient.profileType);
  if (patient.profileType === 'pediatric') {
    return {
      ...form,
      name: patient.name,
      ageMonths: String(patient.ageMonths),
      heightCm: String(patient.heightCm),
      weightKg: String(patient.weightKg),
      feeding: patient.feeding,
      safetyGuidance: patient.safetyGuidance,
      observations: patient.observations,
    };
  }
  return {
    ...form,
    name: patient.name,
    heightCm: String(patient.heightCm),
    weightKg: String(patient.weightKg),
    bodyFatPercent: patient.bodyFatPercent === null ? '' : String(patient.bodyFatPercent),
    labAnalysis: patient.labAnalysis,
    dietEvolution: patient.dietEvolution,
    pathologies: patient.pathologies,
    sportsNutrition: patient.sportsNutrition,
    observations: patient.observations,
  };
}

function getPatientDescription(patient: Patient): string {
  if (patient.profileType === 'pediatric') {
    return `${patient.ageMonths} meses · ${patient.weightKg} kg`;
  }
  return `Adulto · ${patient.weightKg} kg · IMC ${patient.bmi.toFixed(1)}`;
}

export function PacientesPage() {
  const { patients, addPatient, updatePatient } = usePatients();
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);
  const [form, setForm] = useState<PatientFormValues>(() => emptyForm());
  const [saveMessage, setSaveMessage] = useState('');
  const selectedPatient = patients.find((patient) => patient.id === selectedPatientId);
  const adultHeightM = Number(form.heightCm) / 100;
  const calculatedBmi = form.profileType === 'adult'
    && Number(form.weightKg) > 0
    && adultHeightM > 0
    ? (Number(form.weightKg) / (adultHeightM * adultHeightM)).toFixed(1)
    : '—';

  function updateField(field: Exclude<keyof PatientFormValues, 'profileType'>, value: string) {
    setForm((currentForm) => ({ ...currentForm, [field]: value }));
    setSaveMessage('');
  }

  function selectPatient(patient: Patient) {
    setSelectedPatientId(patient.id);
    setForm(patientToForm(patient));
    setSaveMessage('');
  }

  function startNewPatient() {
    setSelectedPatientId(null);
    setForm(emptyForm(form.profileType));
    setSaveMessage('');
  }

  function changeProfileType(profileType: PatientProfileType) {
    setForm((currentForm) => ({ ...emptyForm(profileType), name: currentForm.name }));
    setSaveMessage('');
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = form.name.trim();
    if (!name) {
      setSaveMessage('Ingresa un nombre o identificador para el paciente.');
      return;
    }

    let patientInput: PatientInput;

    if (form.profileType === 'pediatric') {
      patientInput = {
        name,
        profileType: 'pediatric',
        ageMonths: Number(form.ageMonths),
        heightCm: Number(form.heightCm),
        weightKg: Number(form.weightKg),
        feeding: form.feeding,
        safetyGuidance: form.safetyGuidance.trim(),
        observations: form.observations.trim(),
      };
    } else {
      const heightCm = Number(form.heightCm);
      const weightKg = Number(form.weightKg);
      patientInput = {
        name,
        profileType: 'adult',
        weightKg,
        heightCm,
        bmi: weightKg / ((heightCm / 100) ** 2),
        bodyFatPercent: form.bodyFatPercent === '' ? null : Number(form.bodyFatPercent),
        labAnalysis: form.labAnalysis.trim(),
        dietEvolution: form.dietEvolution.trim(),
        pathologies: form.pathologies.trim(),
        sportsNutrition: form.sportsNutrition.trim(),
        observations: form.observations.trim(),
      };
    }

    if (selectedPatientId) {
      updatePatient(selectedPatientId, patientInput);
      setSaveMessage('Los cambios del perfil quedaron actualizados en esta sesión.');
    } else {
      const patient = addPatient(patientInput);
      setSelectedPatientId(patient.id);
      setSaveMessage('Paciente agregado al listado de esta sesión.');
    }
  }

  return (
    <div className={styles.page}>
      <header className={styles.pageHeader}>
        <div>
          <Link className={styles.backLink} to="/">← Inicio</Link>
          <p className={styles.eyebrow}>Gestión de pacientes</p>
          <h1>Pacientes</h1>
          <p className={styles.lead}>
            Perfiles de seguimiento pediátrico y adulto en un solo lugar.
          </p>
        </div>
        <button className={styles.primaryButton} onClick={startNewPatient} type="button">
          Nuevo paciente
        </button>
      </header>

      <div className={styles.workspace}>
        <section aria-labelledby="patient-list-title" className={styles.listPanel}>
          <div className={styles.panelHeading}>
            <h2 id="patient-list-title">Listado</h2>
            <span className={styles.countBadge}>{patients.length}</span>
          </div>
          <p className={styles.panelDescription}>Selecciona un perfil para consultarlo o editarlo.</p>
          <ul className={styles.patientList}>
            {patients.map((patient) => (
              <li key={patient.id}>
                <button
                  aria-pressed={selectedPatientId === patient.id}
                  className={`${styles.patientOption} ${
                    selectedPatientId === patient.id ? styles.patientOptionSelected : ''
                  }`}
                  onClick={() => selectPatient(patient)}
                  type="button"
                >
                  <span aria-hidden="true" className={styles.avatar}>
                    {patient.profileType === 'pediatric' ? 'P' : 'A'}
                  </span>
                  <span className={styles.patientText}>
                    <strong>{patient.name}</strong>
                    <span>{getPatientDescription(patient)}</span>
                  </span>
                  <span className={styles.profileTag}>
                    {patient.profileType === 'pediatric' ? 'Pediátrico' : 'Adulto'}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <p className={styles.exampleNote}>
            Los dos perfiles iniciales son ejemplos editables. Los cambios se mantienen en el estado
            de esta sesión.
          </p>
        </section>

        <section aria-labelledby="patient-form-title" className={styles.formPanel}>
          <div className={styles.panelHeading}>
            <div>
              <p className={styles.eyebrow}>{selectedPatient ? 'Editar perfil' : 'Nuevo registro'}</p>
              <h2 id="patient-form-title">
                {selectedPatient ? selectedPatient.name : 'Datos del paciente'}
              </h2>
            </div>
            {selectedPatient && (
              <span className={styles.editBadge}>Edición</span>
            )}
          </div>

          <form className={styles.patientForm} onSubmit={handleSubmit}>
            <div className={styles.field}>
              <label htmlFor="patient-name">Nombre o identificador</label>
              <input
                autoComplete="off"
                id="patient-name"
                onChange={(event) => updateField('name', event.target.value)}
                required
                value={form.name}
              />
            </div>

            <div className={styles.field}>
              <label htmlFor="profile-type">Tipo de perfil</label>
              <select
                id="profile-type"
                onChange={(event) => {
                  const profileType = event.target.value;
                  if (profileType === 'pediatric' || profileType === 'adult') {
                    changeProfileType(profileType);
                  }
                }}
                value={form.profileType}
              >
                <option value="pediatric">Pediátrico</option>
                <option value="adult">Adulto</option>
              </select>
            </div>

            {form.profileType === 'pediatric' ? (
              <>
                <div className={styles.fieldGrid}>
                  <div className={styles.field}>
                    <label htmlFor="age-months">Edad (meses)</label>
                    <input
                      id="age-months"
                      min="0"
                      onChange={(event) => updateField('ageMonths', event.target.value)}
                      required
                      step="1"
                      type="number"
                      value={form.ageMonths}
                    />
                  </div>
                  <div className={styles.field}>
                    <label htmlFor="pediatric-height">Talla (cm)</label>
                    <input
                      id="pediatric-height"
                      min="0.1"
                      onChange={(event) => updateField('heightCm', event.target.value)}
                      required
                      step="0.1"
                      type="number"
                      value={form.heightCm}
                    />
                  </div>
                  <div className={styles.field}>
                    <label htmlFor="pediatric-weight">Peso (kg)</label>
                    <input
                      id="pediatric-weight"
                      min="0.1"
                      onChange={(event) => updateField('weightKg', event.target.value)}
                      required
                      step="0.1"
                      type="number"
                      value={form.weightKg}
                    />
                  </div>
                  <div className={styles.field}>
                    <label htmlFor="feeding">Lactancia / fórmula</label>
                    <select
                      id="feeding"
                      onChange={(event) => updateField('feeding', event.target.value)}
                      value={form.feeding}
                    >
                      <option value="">Seleccionar</option>
                      <option value="Lactancia materna">Lactancia materna</option>
                      <option value="Fórmula">Fórmula</option>
                      <option value="Lactancia mixta">Lactancia mixta</option>
                      <option value="Alimentación complementaria">Alimentación complementaria</option>
                    </select>
                  </div>
                </div>
                <div className={styles.field}>
                  <label htmlFor="safety-guidance">Pautas de seguridad alimentaria</label>
                  <textarea
                    id="safety-guidance"
                    onChange={(event) => updateField('safetyGuidance', event.target.value)}
                    placeholder="Ej.: evitar frutos secos enteros y cortar alimentos redondos."
                    rows={3}
                    value={form.safetyGuidance}
                  />
                </div>
              </>
            ) : (
              <>
                <div className={styles.fieldGrid}>
                  <div className={styles.field}>
                    <label htmlFor="adult-weight">Peso (kg)</label>
                    <input
                      id="adult-weight"
                      min="0.1"
                      onChange={(event) => updateField('weightKg', event.target.value)}
                      required
                      step="0.1"
                      type="number"
                      value={form.weightKg}
                    />
                  </div>
                  <div className={styles.field}>
                    <label htmlFor="adult-height">Talla (cm)</label>
                    <input
                      id="adult-height"
                      min="0.1"
                      onChange={(event) => updateField('heightCm', event.target.value)}
                      required
                      step="0.1"
                      type="number"
                      value={form.heightCm}
                    />
                  </div>
                  <div className={styles.field}>
                    <label htmlFor="bmi">IMC calculado</label>
                    <output className={styles.calculatedValue} id="bmi">{calculatedBmi}</output>
                  </div>
                  <div className={styles.field}>
                    <label htmlFor="body-fat">Grasa corporal (%)</label>
                    <input
                      id="body-fat"
                      max="100"
                      min="0"
                      onChange={(event) => updateField('bodyFatPercent', event.target.value)}
                      step="0.1"
                      type="number"
                      value={form.bodyFatPercent}
                    />
                  </div>
                </div>
                <div className={styles.field}>
                  <label htmlFor="lab-analysis">Análisis de laboratorio</label>
                  <textarea
                    id="lab-analysis"
                    onChange={(event) => updateField('labAnalysis', event.target.value)}
                    rows={2}
                    value={form.labAnalysis}
                  />
                </div>
                <div className={styles.field}>
                  <label htmlFor="diet-evolution">Evolución de dieta</label>
                  <textarea
                    id="diet-evolution"
                    onChange={(event) => updateField('dietEvolution', event.target.value)}
                    rows={2}
                    value={form.dietEvolution}
                  />
                </div>
                <div className={styles.fieldGrid}>
                  <div className={styles.field}>
                    <label htmlFor="pathologies">Patologías</label>
                    <textarea
                      id="pathologies"
                      onChange={(event) => updateField('pathologies', event.target.value)}
                      rows={2}
                      value={form.pathologies}
                    />
                  </div>
                  <div className={styles.field}>
                    <label htmlFor="sports-nutrition">Nutrición deportiva</label>
                    <textarea
                      id="sports-nutrition"
                      onChange={(event) => updateField('sportsNutrition', event.target.value)}
                      rows={2}
                      value={form.sportsNutrition}
                    />
                  </div>
                </div>
              </>
            )}

            <div className={styles.field}>
              <label htmlFor="observations">Observaciones</label>
              <textarea
                id="observations"
                onChange={(event) => updateField('observations', event.target.value)}
                rows={3}
                value={form.observations}
              />
            </div>

            <div aria-live="polite" className={styles.formFooter}>
              <p className={styles.saveMessage}>{saveMessage}</p>
              <button className={styles.primaryButton} type="submit">
                {selectedPatient ? 'Guardar cambios' : 'Agregar paciente'}
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
