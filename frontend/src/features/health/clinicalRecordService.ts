import { api } from '../../services/api';

export interface MeasurementRecord {
  id: string;
  patientId: string;
  consultationId: string | null;
  measuredAt: string;
  weightKg: number | null;
  heightCm: number | null;
  bmi: number | null;
  waistCm: number | null;
  otherMeasurements: Record<string, unknown> | null;
  observations: string | null;
}

export interface PatientAttentionRecord {
  id: string;
  patientId: string;
  appointmentId: string | null;
  attendedAt: string;
  reason: string | null;
  clinicalSummary: string | null;
  evolution: string | null;
  indications: string | null;
  observations: string | null;
  durationMinutes: number | null;
  measurement: {
    id: string;
    measuredAt: string;
    weightKg: number | null;
    heightCm: number | null;
    bmi: number | null;
    waistCm: number | null;
    observations: string | null;
  } | null;
}

export interface AntecedentRecord {
  id: string;
  patientId: string;
  type: string;
  description: string;
  recordedAt: string;
  observations: string | null;
}

export interface CreateMeasurementInput {
  measuredAt: string;
  weightKg?: number;
  heightCm?: number;
  waistCm?: number;
  observations?: string;
}

export interface CreateAntecedentInput {
  type: string;
  description: string;
  recordedAt: string;
  observations?: string;
}

export async function getMeasurements(patientId: string): Promise<MeasurementRecord[]> {
  const response = await api.get<MeasurementRecord[]>(
    `/patients/${encodeURIComponent(patientId)}/measurements`,
  );
  return response.data;
}

export async function getPatientAttentions(
  patientId: string,
  from: string,
  to: string,
): Promise<PatientAttentionRecord[]> {
  const response = await api.get<PatientAttentionRecord[]>(
    `/patients/${encodeURIComponent(patientId)}/attentions`,
    { params: { from, to } },
  );
  return response.data;
}

export async function createMeasurement(
  patientId: string,
  input: CreateMeasurementInput,
): Promise<MeasurementRecord> {
  const response = await api.post<MeasurementRecord>(
    `/patients/${encodeURIComponent(patientId)}/measurements`,
    input,
  );
  return response.data;
}

export async function getAntecedents(patientId: string): Promise<AntecedentRecord[]> {
  const response = await api.get<AntecedentRecord[]>(
    `/patients/${encodeURIComponent(patientId)}/antecedents`,
  );
  return response.data;
}

export async function createAntecedent(
  patientId: string,
  input: CreateAntecedentInput,
): Promise<AntecedentRecord> {
  const response = await api.post<AntecedentRecord>(
    `/patients/${encodeURIComponent(patientId)}/antecedents`,
    input,
  );
  return response.data;
}
