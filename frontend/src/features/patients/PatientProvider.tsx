import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { PatientContext } from './PatientContext';
import type { Patient, PatientInput, PatientRecordInput } from './PatientContext';
import {
  createPatientRecord as createPatientRecordRequest,
  getPatientRecords,
  updatePatientRecord as updatePatientRecordRequest,
} from './patientService';
import type { PatientRecord } from './patientService';
import { getErrorMessage } from '../../utils/getErrorMessage';

const initialPatients: Patient[] = [
  {
    id: 'example-pediatric',
    name: 'Paciente pediátrico de ejemplo',
    profileType: 'pediatric',
    ageMonths: 18,
    heightCm: 82,
    weightKg: 11.2,
    feeding: 'Lactancia mixta',
    safetyGuidance: 'Evitar frutos secos enteros y cortar alimentos redondos.',
    observations: 'Registro de ejemplo para mostrar el perfil.',
  },
  {
    id: 'example-adult',
    name: 'Paciente adulto de ejemplo',
    profileType: 'adult',
    weightKg: 68,
    heightCm: 165,
    bmi: 25,
    bodyFatPercent: 29,
    labAnalysis: 'Ejemplo: control de laboratorio pendiente.',
    dietEvolution: 'Registro inicial de ejemplo.',
    pathologies: '',
    sportsNutrition: 'Sin pautas deportivas registradas.',
    observations: 'Registro de ejemplo para mostrar el perfil.',
  },
];

function addPatientId(patient: PatientInput, id: string): Patient {
  return { ...patient, id };
}

function recordToPatient(record: PatientRecord): Patient {
  const ageMonths = record.dateOfBirth
    ? Math.max(
        0,
        (new Date().getFullYear() - new Date(record.dateOfBirth).getFullYear()) * 12
          + new Date().getMonth()
          - new Date(record.dateOfBirth).getMonth(),
      )
    : null;
  const common = {
    id: record.id,
    name: `${record.name} ${record.surname}`.trim(),
    surname: record.surname,
    dni: record.dni ?? '',
    dateOfBirth: record.dateOfBirth ?? '',
    sex: record.sex ?? '',
    email: record.email ?? '',
    phone: record.phone ?? '',
    address: record.address ?? '',
    observations: record.observations ?? '',
    isDatabaseRecord: true,
  };

  if (ageMonths !== null && ageMonths < 216) {
    return {
      ...common,
      profileType: 'pediatric',
      ageMonths,
      heightCm: 0,
      weightKg: 0,
      feeding: '',
      safetyGuidance: '',
    };
  }
  return {
    ...common,
    profileType: 'adult',
    heightCm: 0,
    weightKg: 0,
    bmi: 0,
    bodyFatPercent: null,
    labAnalysis: '',
    dietEvolution: '',
    pathologies: '',
    sportsNutrition: '',
  };
}

interface PatientProviderProps {
  children: ReactNode;
}

export function PatientProvider({ children }: PatientProviderProps) {
  const [patients, setPatients] = useState<Patient[]>(() =>
    window.sessionStorage.getItem('nutriquenta_session') ? [] : initialPatients,
  );
  const [isLoadingPatients, setIsLoadingPatients] = useState(
    () => Boolean(window.sessionStorage.getItem('nutriquenta_session')),
  );
  const [patientLoadError, setPatientLoadError] = useState('');
  const nextId = useRef(1);

  useEffect(() => {
    if (!window.sessionStorage.getItem('nutriquenta_session')) return;

    let isMounted = true;
    getPatientRecords()
      .then((records) => {
        if (isMounted) {
          setPatients((currentPatients) => [
            ...records.map(recordToPatient),
            ...currentPatients.filter((patient) => !patient.isDatabaseRecord),
          ]);
        }
      })
      .catch((error: unknown) => {
        if (isMounted) setPatientLoadError(getErrorMessage(error));
      })
      .finally(() => {
        if (isMounted) setIsLoadingPatients(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const addPatient = useCallback((patient: PatientInput): Patient => {
    const newPatient = addPatientId(patient, `patient-${nextId.current}`);
    nextId.current += 1;
    setPatients((currentPatients) => [newPatient, ...currentPatients]);
    return newPatient;
  }, []);

  const updatePatient = useCallback((id: string, updatedPatient: PatientInput) => {
    setPatients((currentPatients) =>
      currentPatients.map((patient) =>
        patient.id === id ? addPatientId(updatedPatient, id) : patient,
      ),
    );
  }, []);

  const createPatientRecord = useCallback(async (patient: PatientRecordInput) => {
    try {
      const savedPatient = recordToPatient(await createPatientRecordRequest(patient));
      setPatients((currentPatients) => [savedPatient, ...currentPatients]);
      setPatientLoadError('');
      return savedPatient;
    } catch (error) {
      setPatientLoadError(getErrorMessage(error));
      throw error;
    }
  }, []);

  const updatePatientRecord = useCallback(
    async (id: string, patient: PatientRecordInput) => {
      try {
        const savedPatient = recordToPatient(await updatePatientRecordRequest(id, patient));
        setPatients((currentPatients) =>
          currentPatients.map((currentPatient) =>
            currentPatient.id === id ? savedPatient : currentPatient,
          ),
        );
        setPatientLoadError('');
        return savedPatient;
      } catch (error) {
        setPatientLoadError(getErrorMessage(error));
        throw error;
      }
    },
    [],
  );

  const value = useMemo(
    () => ({
      patients,
      isLoadingPatients,
      patientLoadError,
      addPatient,
      updatePatient,
      createPatientRecord,
      updatePatientRecord,
    }),
    [
      patients,
      isLoadingPatients,
      patientLoadError,
      addPatient,
      updatePatient,
      createPatientRecord,
      updatePatientRecord,
    ],
  );

  return <PatientContext.Provider value={value}>{children}</PatientContext.Provider>;
}
