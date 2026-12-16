import { api } from '../../services/api';
import type { CreateConsultationInput, Consultation } from '../../types/consultation';

export type ConsultationRecord = Consultation;

export async function getConsultationRecords(): Promise<ConsultationRecord[]> {
  const response = await api.get<ConsultationRecord[]>('/consultations');
  return response.data;
}

export async function createConsultationRecord(
  input: CreateConsultationInput,
): Promise<ConsultationRecord> {
  const response = await api.post<ConsultationRecord>('/consultations', input);
  return response.data;
}
