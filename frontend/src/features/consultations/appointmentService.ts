import { api } from '../../services/api';

export interface AppointmentRecord {
  id: string;
  patientId: string;
  patientName: string;
  startsAt: string;
  endsAt: string;
  status: 'pendiente' | 'confirmado' | 'cancelado' | 'atendido' | 'ausente';
  reason: string | null;
  observations: string | null;
}

export async function getAppointmentRecords(): Promise<AppointmentRecord[]> {
  const response = await api.get<AppointmentRecord[]>('/appointments');
  return response.data;
}
