export type ConsultationStatus = 'completed' | 'reserved' | 'cancelled';
export type AppointmentStatus = 'attended' | 'reserved' | 'cancelled' | 'absent';
export type CalendarSyncStatus = 'not_synced' | 'sync_pending' | 'synced' | 'failed';
export type AppointmentReminderStatus =
  | 'not_scheduled'
  | 'scheduled'
  | 'sent'
  | 'failed'
  | 'cancelled';

export interface Consultation {
  id: string;
  patientId: string;
  appointmentId: string | null;
  startsAt: string;
  reason: string;
  clinicalSummary: string;
  evolution: string;
  indications: string;
  observations: string;
  status: ConsultationStatus;
}

export interface Appointment {
  id: string;
  patientId: string;
  consultationId: string;
  startsAt: string;
  durationMinutes: number;
  status: AppointmentStatus;
  calendarEventId: string | null;
  calendarSyncStatus: CalendarSyncStatus;
  reminderChannel: 'whatsapp' | null;
  reminderStatus: AppointmentReminderStatus;
  reason?: string;
  patientName?: string;
  isDatabaseRecord?: boolean;
}

export interface CreateConsultationInput {
  patientId: string;
  startsAt: string;
  durationMinutes: number;
  reason: string;
  clinicalSummary: string;
  evolution: string;
  indications: string;
  observations: string;
  status: ConsultationStatus;
}

export interface CreateAppointmentInput {
  patientId: string;
  startsAt: string;
  durationMinutes: number;
  reason: string;
}

export interface RescheduleAppointmentInput {
  appointmentId: string;
  startsAt: string;
  durationMinutes: number;
}

export interface CompleteAppointmentInput {
  evolution: string;
  indications: string;
  observations: string;
  weightKg: number | null;
  heightCm: number | null;
  waistCm: number | null;
  measurementObservations: string;
}

export type AppointmentOperationResult =
  | {
      ok: true;
      appointment: Appointment;
      consultation: Consultation;
    }
  | {
      ok: false;
      code: 'invalid' | 'overlap' | 'not_found' | 'not_reserved';
      message: string;
    };

export type CreateConsultationResult =
  | {
      ok: true;
      consultation: Consultation;
      appointment: Appointment | null;
    }
  | {
      ok: false;
      code: 'invalid' | 'overlap';
      message: string;
    };
