import { api } from '../../services/api';

export interface AppointmentRecord {
  id: string;
  patientId: string;
  patientName: string;
  consultationId: string;
  startsAt: string;
  endsAt: string;
  status: 'reserved' | 'attended' | 'cancelled' | 'absent' | 'pendiente' | 'confirmado' | 'cancelado' | 'atendido' | 'ausente';
  reason: string | null;
  observations: string | null;
}

export interface CreateAppointmentRecordInput {
  patientId: string;
  startsAt: string;
  durationMinutes: number;
  reason: string;
}

export interface UpdateAppointmentRecordInput {
  startsAt?: string;
  durationMinutes?: number;
  status?: 'reserved' | 'attended' | 'cancelled' | 'absent';
  evolution?: string;
  indications?: string;
  observations?: string;
  weightKg?: number | null;
  heightCm?: number | null;
  waistCm?: number | null;
  measurementObservations?: string;
}

export async function getAppointmentRecords(): Promise<AppointmentRecord[]> {
  const response = await api.get<AppointmentRecord[]>('/appointments');
  return response.data;
}

export async function createAppointmentRecord(
  input: CreateAppointmentRecordInput,
): Promise<AppointmentRecord> {
  const response = await api.post<AppointmentRecord>('/appointments', input);
  return response.data;
}

export async function updateAppointmentRecord(
  id: string,
  input: UpdateAppointmentRecordInput,
): Promise<AppointmentRecord> {
  const response = await api.patch<AppointmentRecord>(`/appointments/${encodeURIComponent(id)}`, input);
  return response.data;
}
