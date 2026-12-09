import { useCallback, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { PatientContext } from './PatientContext';
import type { Patient, PatientInput } from './PatientContext';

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

interface PatientProviderProps {
  children: ReactNode;
}

export function PatientProvider({ children }: PatientProviderProps) {
  const [patients, setPatients] = useState<Patient[]>(initialPatients);
  const nextId = useRef(1);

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

  const value = useMemo(
    () => ({ patients, addPatient, updatePatient }),
    [patients, addPatient, updatePatient],
  );

  return <PatientContext.Provider value={value}>{children}</PatientContext.Provider>;
}
