import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import type {
  Patient,
  PatientInput,
  PatientRecordInput,
} from '../features/patients/PatientContext';
import { usePatients } from '../features/patients/usePatients';
import { getErrorMessage } from '../utils/getErrorMessage';
import styles from './PacientesPage.module.css';

type PatientFormValues = PatientRecordInput;

function emptyForm(): PatientFormValues {
  return {
    name: '',
    surname: '',
    dni: '',
    dateOfBirth: '',
    sex: '',
    email: '',
    phone: '',
    address: '',
    observations: '',
  };
}

function patientToForm(patient: Patient): PatientFormValues {
  const [firstName = patient.name, ...surnameParts] = patient.name.split(' ');
  return {
    name: firstName,
    surname: patient.surname ?? surnameParts.join(' '),
    dni: patient.dni ?? '',
    dateOfBirth: patient.dateOfBirth ?? '',
    sex: patient.sex ?? '',
    email: patient.email ?? '',
    phone: patient.phone ?? '',
    address: patient.address ?? '',
    observations: patient.observations,
  };
}

function updateExamplePatient(
  patient: Patient,
  values: PatientFormValues,
): PatientInput {
  const updatedFields = {
    name: `${values.name.trim()} ${values.surname.trim()}`.trim(),
    surname: values.surname.trim(),
    dni: values.dni.trim(),
    dateOfBirth: values.dateOfBirth,
    sex: values.sex,
    email: values.email.trim(),
    phone: values.phone.trim(),
    address: values.address.trim(),
    observations: values.observations.trim(),
  };
  if (patient.profileType === 'pediatric') {
    return { ...patient, ...updatedFields };
  }
  return { ...patient, ...updatedFields };
}

function getPatientDescription(patient: Patient): string {
  if (patient.isDatabaseRecord) {
    return [patient.email, patient.phone].filter(Boolean).join(' · ') || 'Sin contacto registrado';
  }
  if (patient.profileType === 'pediatric') {
    return `${patient.ageMonths} meses · ${patient.weightKg} kg`;
  }
  return `Adulto · ${patient.weightKg} kg · IMC ${patient.bmi.toFixed(1)}`;
}

export function PacientesPage() {
  const {
    patients,
    isLoadingPatients,
    patientLoadError,
    createPatientRecord,
    updatePatientRecord,
    updatePatient,
  } = usePatients();
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);
  const [form, setForm] = useState<PatientFormValues>(() => emptyForm());
  const [saveMessage, setSaveMessage] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const selectedPatient = patients.find((patient) => patient.id === selectedPatientId);

  function updateField(field: keyof PatientFormValues, value: string) {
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
    setForm(emptyForm());
    setSaveMessage('');
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSaving(true);
    setSaveMessage('');
    const patientRecord: PatientRecordInput = {
      ...form,
      name: form.name.trim(),
      surname: form.surname.trim(),
      dni: form.dni.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      address: form.address.trim(),
      observations: form.observations.trim(),
    };

    try {
      if (selectedPatient?.isDatabaseRecord) {
        const savedPatient = await updatePatientRecord(selectedPatient.id, patientRecord);
        setSelectedPatientId(savedPatient.id);
        setForm(patientToForm(savedPatient));
        setSaveMessage('Los cambios se guardaron en la base de datos.');
      } else if (selectedPatient) {
        updatePatient(
          selectedPatient.id,
          updateExamplePatient(selectedPatient, patientRecord),
        );
        setSaveMessage('Perfil de ejemplo actualizado solo en esta sesión.');
      } else {
        const savedPatient = await createPatientRecord(patientRecord);
        setSelectedPatientId(savedPatient.id);
        setForm(patientToForm(savedPatient));
        setSaveMessage('Paciente guardado en la base de datos y agregado al listado.');
      }
    } catch (error) {
      setSaveMessage(`No se pudo guardar el paciente: ${getErrorMessage(error)}`);
    } finally {
      setIsSaving(false);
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
            Datos personales y de contacto vinculados a los registros de la base de datos.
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
          {patientLoadError && (
            <p className={styles.databaseNotice} role="alert">
              No se pudieron sincronizar los pacientes con la base de datos: {patientLoadError}
            </p>
          )}
          {isLoadingPatients && (
            <p className={styles.panelDescription}>Cargando pacientes guardados...</p>
          )}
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
                    {patient.isDatabaseRecord ? '✓' : patient.profileType === 'pediatric' ? 'P' : 'A'}
                  </span>
                  <span className={styles.patientText}>
                    <strong>{patient.name}</strong>
                    <span>{getPatientDescription(patient)}</span>
                  </span>
                  <span className={styles.profileTag}>
                    {patient.isDatabaseRecord
                      ? `ID ${patient.id}`
                      : patient.profileType === 'pediatric' ? 'Pediátrico' : 'Adulto'}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {!isLoadingPatients && patients.length === 0 && (
            <p className={styles.panelDescription}>Todavía no hay pacientes registrados.</p>
          )}
          {patients.some((patient) => !patient.isDatabaseRecord) && (
            <p className={styles.exampleNote}>
              Los perfiles iniciales identificados como pediátrico o adulto son ejemplos de la sesión.
              Los nuevos registros se guardan en la base de datos.
            </p>
          )}
        </section>

        <section aria-labelledby="patient-form-title" className={styles.formPanel}>
          <div className={styles.panelHeading}>
            <div>
              <p className={styles.eyebrow}>{selectedPatient ? 'Editar registro' : 'Nuevo registro'}</p>
              <h2 id="patient-form-title">
                {selectedPatient ? selectedPatient.name : 'Datos del paciente'}
              </h2>
            </div>
            {selectedPatient && (
              <span className={styles.editBadge}>
                {selectedPatient.isDatabaseRecord ? `ID ${selectedPatient.id}` : 'Ejemplo'}
              </span>
            )}
          </div>

          <form className={styles.patientForm} onSubmit={handleSubmit}>
            <div className={styles.fieldGrid}>
              <div className={styles.field}>
                <label htmlFor="patient-name">Nombre</label>
                <input
                  autoComplete="given-name"
                  id="patient-name"
                  maxLength={100}
                  onChange={(event) => updateField('name', event.target.value)}
                  required
                  value={form.name}
                />
              </div>
              <div className={styles.field}>
                <label htmlFor="patient-surname">Apellido</label>
                <input
                  autoComplete="family-name"
                  id="patient-surname"
                  maxLength={100}
                  onChange={(event) => updateField('surname', event.target.value)}
                  required
                  value={form.surname}
                />
              </div>
              <div className={styles.field}>
                <label htmlFor="patient-dni">DNI</label>
                <input
                  autoComplete="off"
                  id="patient-dni"
                  maxLength={20}
                  onChange={(event) => updateField('dni', event.target.value)}
                  value={form.dni}
                />
              </div>
              <div className={styles.field}>
                <label htmlFor="patient-birth-date">Fecha de nacimiento</label>
                <input
                  autoComplete="bday"
                  id="patient-birth-date"
                  onChange={(event) => updateField('dateOfBirth', event.target.value)}
                  type="date"
                  value={form.dateOfBirth}
                />
              </div>
              <div className={styles.field}>
                <label htmlFor="patient-sex">Sexo</label>
                <select
                  id="patient-sex"
                  onChange={(event) => updateField('sex', event.target.value)}
                  value={form.sex}
                >
                  <option value="">Sin especificar</option>
                  <option value="Femenino">Femenino</option>
                  <option value="Masculino">Masculino</option>
                  <option value="Otro">Otro</option>
                  <option value="Prefiere no decir">Prefiere no decir</option>
                </select>
              </div>
              <div className={styles.field}>
                <label htmlFor="patient-email">Email</label>
                <input
                  autoComplete="email"
                  id="patient-email"
                  maxLength={150}
                  onChange={(event) => updateField('email', event.target.value)}
                  type="email"
                  value={form.email}
                />
              </div>
              <div className={styles.field}>
                <label htmlFor="patient-phone">Teléfono</label>
                <input
                  autoComplete="tel"
                  id="patient-phone"
                  maxLength={30}
                  onChange={(event) => updateField('phone', event.target.value)}
                  type="tel"
                  value={form.phone}
                />
              </div>
            </div>
            <div className={styles.field}>
              <label htmlFor="patient-address">Dirección</label>
              <textarea
                autoComplete="street-address"
                id="patient-address"
                onChange={(event) => updateField('address', event.target.value)}
                rows={2}
                value={form.address}
              />
            </div>
            <div className={styles.field}>
              <label htmlFor="patient-observations">Observaciones</label>
              <textarea
                id="patient-observations"
                onChange={(event) => updateField('observations', event.target.value)}
                rows={3}
                value={form.observations}
              />
            </div>

            <div aria-live="polite" className={styles.formFooter}>
              <p className={styles.saveMessage}>{saveMessage}</p>
              <button className={styles.primaryButton} disabled={isSaving} type="submit">
                {isSaving ? 'Guardando...' : selectedPatient ? 'Guardar cambios' : 'Agregar paciente'}
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
