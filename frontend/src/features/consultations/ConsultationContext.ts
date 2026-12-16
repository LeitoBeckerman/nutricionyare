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
  createConsultation: (input: CreateConsultationInput) => CreateConsultationResult;
  createAppointment: (input: CreateAppointmentInput) => AppointmentOperationResult;
  rescheduleAppointment: (input: RescheduleAppointmentInput) => AppointmentOperationResult;
  cancelAppointment: (appointmentId: string) => AppointmentOperationResult;
  completeAppointment: (
    appointmentId: string,
    notes: CompleteAppointmentInput,
  ) => AppointmentOperationResult;
}

export const ConsultationContext = createContext<ConsultationContextValue | null>(null);
