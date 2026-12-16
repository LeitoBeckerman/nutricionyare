import { createContext } from 'react';
import type {
  Appointment,
  AppointmentOperationResult,
  Consultation,
  CompleteAppointmentInput,
  CreateAppointmentInput,
  CreateConsultationInput,
  CreateConsultationResult,
  RescheduleAppointmentInput,
} from '../../types/consultation';

export interface ConsultationContextValue {
  consultations: Consultation[];
  appointments: Appointment[];
  appointmentsLoadError: string;
  createConsultation: (input: CreateConsultationInput) => Promise<CreateConsultationResult>;
  createAppointment: (input: CreateAppointmentInput) => Promise<AppointmentOperationResult>;
  rescheduleAppointment: (input: RescheduleAppointmentInput) => Promise<AppointmentOperationResult>;
  cancelAppointment: (appointmentId: string) => Promise<AppointmentOperationResult>;
  completeAppointment: (
    appointmentId: string,
    notes: CompleteAppointmentInput,
  ) => Promise<AppointmentOperationResult>;
}

export const ConsultationContext = createContext<ConsultationContextValue | null>(null);
