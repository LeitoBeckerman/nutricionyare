import { createContext } from 'react';

export type PatientProfileType = 'pediatric' | 'adult';

interface PatientBase {
  id: string;
  name: string;
  profileType: PatientProfileType;
}

export interface PediatricPatient extends PatientBase {
  profileType: 'pediatric';
  ageMonths: number;
  heightCm: number;
  weightKg: number;
  feeding: string;
  safetyGuidance: string;
  observations: string;
}

export interface AdultPatient extends PatientBase {
  profileType: 'adult';
  weightKg: number;
  heightCm: number;
  bmi: number;
  bodyFatPercent: number | null;
  labAnalysis: string;
  dietEvolution: string;
  pathologies: string;
  sportsNutrition: string;
  observations: string;
}

export type Patient = PediatricPatient | AdultPatient;
type WithoutId<T> = T extends Patient ? Omit<T, 'id'> : never;
export type PatientInput = WithoutId<Patient>;

export interface PatientContextValue {
  patients: Patient[];
  addPatient: (patient: PatientInput) => Patient;
  updatePatient: (id: string, patient: PatientInput) => void;
}

export const PatientContext = createContext<PatientContextValue | null>(null);
