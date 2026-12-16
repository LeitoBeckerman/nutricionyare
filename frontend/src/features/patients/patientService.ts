import { api } from '../../services/api';
import type { PatientRecordInput } from './PatientContext';

export interface PatientRecord {
  id: string;
  name: string;
  surname: string;
  dni: string | null;
  dateOfBirth: string | null;
  sex: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  observations: string | null;
  active: boolean;
}

export async function getPatientRecords(): Promise<PatientRecord[]> {
  const response = await api.get<PatientRecord[]>('/patients');
  return response.data;
}

export async function createPatientRecord(
  patient: PatientRecordInput,
): Promise<PatientRecord> {
  const response = await api.post<PatientRecord>('/patients', patient);
  return response.data;
}

export async function updatePatientRecord(
  id: string,
  patient: PatientRecordInput,
): Promise<PatientRecord> {
  const response = await api.patch<PatientRecord>(`/patients/${encodeURIComponent(id)}`, patient);
  return response.data;
}
