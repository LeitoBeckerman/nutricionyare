import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { usePatients } from '../patients/usePatients';
import { ConsultationContext } from './ConsultationContext';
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
import {
  createAppointmentRecord as createAppointmentRequest,
  getAppointmentRecords,
  updateAppointmentRecord as updateAppointmentRequest,
} from './appointmentService';
import {
  createConsultationRecord as createConsultationRequest,
  getConsultationRecords,
} from './consultationService';
import { getErrorMessage } from '../../utils/getErrorMessage';

interface ConsultationState {
  consultations: Consultation[];
  appointments: Appointment[];
}

function localDateAt(offsetDays: number, hour: number, minute: number): string {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  date.setHours(hour, minute, 0, 0);
  return date.toISOString();
}

function createInitialState(includeExamples: boolean): ConsultationState {
  if (!includeExamples) {
    return { consultations: [], appointments: [] };
  }

  const completedStartsAt = localDateAt(-2, 10, 0);
  const reservedStartsAt = localDateAt(1, 9, 30);

  const consultations: Consultation[] = [
    {
      id: 'consultation-example-completed',
      patientId: 'example-adult',
      appointmentId: 'appointment-example-completed',
      startsAt: completedStartsAt,
      reason: 'Control de seguimiento nutricional',
      clinicalSummary: 'Revisión general de hábitos y composición corporal.',
      evolution: 'Refiere mayor regularidad en las comidas principales.',
      indications: 'Mantener el registro de comidas hasta el próximo control.',
      observations: 'Ejemplo de historial para el perfil adulto.',
      status: 'completed',
    },
    {
      id: 'consultation-example-reserved',
      patientId: 'example-pediatric',
      appointmentId: 'appointment-example-reserved',
      startsAt: reservedStartsAt,
      reason: 'Control pediátrico',
      clinicalSummary: '',
      evolution: '',
      indications: '',
      observations: '',
      status: 'reserved',
    },
  ];

  const appointments: Appointment[] = [
    {
      id: 'appointment-example-completed',
      patientId: 'example-adult',
      consultationId: 'consultation-example-completed',
      startsAt: completedStartsAt,
      durationMinutes: 60,
      status: 'attended',
      calendarEventId: null,
      calendarSyncStatus: 'not_synced',
      reminderChannel: null,
      reminderStatus: 'not_scheduled',
    },
    {
      id: 'appointment-example-reserved',
      patientId: 'example-pediatric',
      consultationId: 'consultation-example-reserved',
      startsAt: reservedStartsAt,
      durationMinutes: 45,
      status: 'reserved',
      calendarEventId: null,
      calendarSyncStatus: 'not_synced',
      reminderChannel: 'whatsapp',
      reminderStatus: 'not_scheduled',
    },
  ];

  return { consultations, appointments };
}

function isValidDuration(durationMinutes: number): boolean {
  return Number.isInteger(durationMinutes)
    && durationMinutes >= 15
    && durationMinutes <= 480
    && durationMinutes % 15 === 0;
}

function hasAppointmentOverlap(
  appointments: Appointment[],
  startsAt: number,
  durationMinutes: number,
  ignoredAppointmentId?: string,
): boolean {
  const endsAt = startsAt + durationMinutes * 60_000;
  return appointments.some((appointment) => {
    if (
      appointment.id === ignoredAppointmentId
      || appointment.status === 'cancelled'
    ) {
      return false;
    }

    const appointmentStartsAt = new Date(appointment.startsAt).getTime();
    const appointmentEndsAt = appointmentStartsAt + appointment.durationMinutes * 60_000;
    return startsAt < appointmentEndsAt && endsAt > appointmentStartsAt;
  });
}

function createAppointmentRecord(
  id: string,
  consultationId: string,
  patientId: string,
  startsAt: string,
  durationMinutes: number,
): Appointment {
  return {
    id,
    consultationId,
    patientId,
    startsAt,
    durationMinutes,
    status: 'reserved',
    calendarEventId: null,
    calendarSyncStatus: 'not_synced',
    reminderChannel: 'whatsapp',
    reminderStatus: 'not_scheduled',
  };
}

function operationError(
  code: 'invalid' | 'overlap' | 'not_found' | 'not_reserved',
  message: string,
): AppointmentOperationResult {
  return { ok: false, code, message };
}

interface ConsultationProviderProps {
  children: ReactNode;
}

export function ConsultationProvider({ children }: ConsultationProviderProps) {
  const { patients } = usePatients();
  const hasSession = Boolean(window.sessionStorage.getItem('nutriquenta_session'));
  const [state, setState] = useState(() =>
    createInitialState(!hasSession),
  );
  const [appointmentsLoadError, setAppointmentsLoadError] = useState('');
  const currentState = useRef(state);
  const nextId = useRef(1);

  useEffect(() => {
    if (!hasSession) return;
    let isMounted = true;
    Promise.all([getAppointmentRecords(), getConsultationRecords()])
      .then(([records, consultationRecords]) => {
        if (!isMounted) return;
        const persistedAppointments: Appointment[] = records.map((record) => ({
          id: record.id,
          patientId: record.patientId,
          patientName: record.patientName,
          consultationId: record.consultationId,
          startsAt: record.startsAt,
          durationMinutes: Math.round(
            (new Date(record.endsAt).getTime() - new Date(record.startsAt).getTime()) / 60_000,
          ),
          status: record.status === 'attended' || record.status === 'atendido'
            ? 'attended'
            : record.status === 'cancelled' || record.status === 'cancelado'
              ? 'cancelled'
              : record.status === 'absent' || record.status === 'ausente'
                ? 'absent'
                : 'reserved',
          calendarEventId: null,
          calendarSyncStatus: 'not_synced',
          reminderChannel: null,
          reminderStatus: 'not_scheduled',
          reason: record.reason ?? '',
          isDatabaseRecord: true,
        }));
        const nextState: ConsultationState = {
          consultations: [
            ...consultationRecords,
            ...currentState.current.consultations.filter(
              (consultation) => !/^\d+$/.test(consultation.id),
            ),
          ],
          appointments: persistedAppointments,
        };
        currentState.current = nextState;
        setState(nextState);
        setAppointmentsLoadError('');
      })
      .catch((error: unknown) => {
        if (isMounted) setAppointmentsLoadError(getErrorMessage(error));
      });

    return () => {
      isMounted = false;
    };
  }, [hasSession]);

  const createConsultation = useCallback(
    async (input: CreateConsultationInput): Promise<CreateConsultationResult> => {
      if (!patients.some((patient) => patient.id === input.patientId)) {
        return {
          ok: false,
          code: 'invalid',
          message: 'Selecciona un paciente existente para registrar la consulta.',
        };
      }

      const startDate = new Date(input.startsAt);
      const startsAt = startDate.getTime();
      if (!Number.isFinite(startsAt) || !isValidDuration(input.durationMinutes)) {
        return {
          ok: false,
          code: 'invalid',
          message: 'Revisa la fecha, la hora y la duración de la consulta.',
        };
      }

      const isFuture = startsAt > Date.now();
      if (!isFuture && input.status === 'reserved') {
        return {
          ok: false,
          code: 'invalid',
          message: 'Un turno reservado debe tener una fecha y hora futuras.',
        };
      }

      if (
        isFuture
        && hasAppointmentOverlap(
          currentState.current.appointments,
          startsAt,
          input.durationMinutes,
        )
      ) {
        return {
          ok: false,
          code: 'overlap',
          message: 'Ese horario se solapa con otro turno reservado. Elige otro horario.',
        };
      }

      if (hasSession) {
        try {
          const consultation = await createConsultationRequest({
            ...input,
            startsAt: startDate.toISOString(),
            status: isFuture ? 'reserved' : input.status,
          });
          const appointment = consultation.appointmentId
            ? {
                ...createAppointmentRecord(
                  consultation.appointmentId,
                  consultation.id,
                  consultation.patientId,
                  consultation.startsAt,
                  input.durationMinutes,
                ),
                status: consultation.status === 'completed'
                  ? 'attended' as const
                  : consultation.status === 'cancelled'
                    ? 'cancelled' as const
                    : 'reserved' as const,
                isDatabaseRecord: true,
              }
            : null;
          const nextState: ConsultationState = {
            consultations: [consultation, ...currentState.current.consultations],
            appointments: appointment
              ? [appointment, ...currentState.current.appointments]
              : currentState.current.appointments,
          };
          currentState.current = nextState;
          setState(nextState);
          return { ok: true, consultation, appointment };
        } catch (error) {
          return {
            ok: false,
            code: 'invalid',
            message: getErrorMessage(error),
          };
        }
      }

      const sequence = nextId.current;
      nextId.current += 1;
      const consultationId = `consultation-${sequence}`;
      const appointmentId = isFuture ? `appointment-${sequence}` : null;
      const normalizedStartsAt = startDate.toISOString();
      const consultation: Consultation = {
        id: consultationId,
        patientId: input.patientId,
        appointmentId,
        startsAt: normalizedStartsAt,
        reason: input.reason,
        clinicalSummary: input.clinicalSummary,
        evolution: input.evolution,
        indications: input.indications,
        observations: input.observations,
        status: isFuture ? 'reserved' : input.status,
      };
      const appointment: Appointment | null = appointmentId
        ? createAppointmentRecord(
            appointmentId,
            consultationId,
            input.patientId,
            normalizedStartsAt,
            input.durationMinutes,
          )
        : null;
      const nextState: ConsultationState = {
        consultations: [consultation, ...currentState.current.consultations],
        appointments: appointment
          ? [appointment, ...currentState.current.appointments]
          : currentState.current.appointments,
      };

      currentState.current = nextState;
      setState(nextState);
      return { ok: true, consultation, appointment };
    },
    [hasSession, patients],
  );

  const createAppointment = useCallback(
    async (input: CreateAppointmentInput): Promise<AppointmentOperationResult> => {
      const startDate = new Date(input.startsAt);
      const startsAt = startDate.getTime();
      if (
        !patients.some((patient) => patient.id === input.patientId)
        || !Number.isFinite(startsAt)
        || startsAt <= Date.now()
        || !isValidDuration(input.durationMinutes)
        || !input.reason.trim()
      ) {
        return operationError(
          'invalid',
          'Selecciona un paciente e ingresa un horario futuro, una duración y un motivo válidos.',
        );
      }

      if (hasSession) {
        try {
          const record = await createAppointmentRequest({
            patientId: input.patientId,
            startsAt: startDate.toISOString(),
            durationMinutes: input.durationMinutes,
            reason: input.reason.trim(),
          });
          const consultationId = record.consultationId;
          const appointment: Appointment = {
            id: record.id,
            patientId: record.patientId,
            patientName: record.patientName,
            consultationId,
            startsAt: record.startsAt,
            durationMinutes: Math.round(
              (new Date(record.endsAt).getTime() - new Date(record.startsAt).getTime()) / 60_000,
            ),
            status: 'reserved',
            calendarEventId: null,
            calendarSyncStatus: 'not_synced',
            reminderChannel: null,
            reminderStatus: 'not_scheduled',
            reason: record.reason ?? '',
            isDatabaseRecord: true,
          };
          const consultation: Consultation = {
            id: consultationId,
            patientId: record.patientId,
            appointmentId: record.id,
            startsAt: record.startsAt,
            reason: record.reason ?? '',
            clinicalSummary: '',
            evolution: '',
            indications: '',
            observations: '',
            status: 'reserved',
          };
          const nextState: ConsultationState = {
            consultations: [consultation, ...currentState.current.consultations],
            appointments: [appointment, ...currentState.current.appointments],
          };
          currentState.current = nextState;
          setState(nextState);
          return { ok: true, appointment, consultation };
        } catch (error) {
          return operationError('invalid', getErrorMessage(error));
        }
      }

      if (
        hasAppointmentOverlap(
          currentState.current.appointments,
          startsAt,
          input.durationMinutes,
        )
      ) {
        return operationError(
          'overlap',
          'Ese horario se solapa con otro turno reservado. Elige otro horario.',
        );
      }

      const sequence = nextId.current;
      nextId.current += 1;
      const consultationId = `consultation-${sequence}`;
      const appointmentId = `appointment-${sequence}`;
      const normalizedStartsAt = startDate.toISOString();
      const consultation: Consultation = {
        id: consultationId,
        patientId: input.patientId,
        appointmentId,
        startsAt: normalizedStartsAt,
        reason: input.reason.trim(),
        clinicalSummary: '',
        evolution: '',
        indications: '',
        observations: '',
        status: 'reserved',
      };
      const appointment = createAppointmentRecord(
        appointmentId,
        consultationId,
        input.patientId,
        normalizedStartsAt,
        input.durationMinutes,
      );
      const nextState: ConsultationState = {
        consultations: [consultation, ...currentState.current.consultations],
        appointments: [appointment, ...currentState.current.appointments],
      };

      currentState.current = nextState;
      setState(nextState);
      return { ok: true, appointment, consultation };
    },
    [hasSession, patients],
  );

  const rescheduleAppointment = useCallback(
    async (input: RescheduleAppointmentInput): Promise<AppointmentOperationResult> => {
      const { appointments, consultations } = currentState.current;
      const appointment = appointments.find((item) => item.id === input.appointmentId);
      if (!appointment) {
        return operationError('not_found', 'No se encontró el turno solicitado.');
      }
      if (appointment.status !== 'reserved') {
        return operationError('not_reserved', 'Solo se pueden reprogramar turnos reservados.');
      }

      const startDate = new Date(input.startsAt);
      const startsAt = startDate.getTime();
      if (
        !Number.isFinite(startsAt)
        || startsAt <= Date.now()
        || !isValidDuration(input.durationMinutes)
      ) {
        return operationError(
          'invalid',
          'El nuevo horario debe ser futuro y la duración debe estar entre 15 minutos y 8 horas.',
        );
      }
      if (
        hasAppointmentOverlap(
          appointments,
          startsAt,
          input.durationMinutes,
          appointment.id,
        )
      ) {
        return operationError(
          'overlap',
          'Ese horario se solapa con otro turno reservado. Elige otro horario.',
        );
      }

      const consultation = consultations.find(
        (item) => item.id === appointment.consultationId
          && item.appointmentId === appointment.id,
      );
      if (!consultation) {
        return operationError('invalid', 'El turno no tiene una consulta vinculada válida.');
      }

      if (hasSession) {
        try {
          const record = await updateAppointmentRequest(appointment.id, {
            startsAt: startDate.toISOString(),
            durationMinutes: input.durationMinutes,
          });
          const updatedAppointment: Appointment = {
            ...appointment,
            startsAt: record.startsAt,
            durationMinutes: Math.round(
              (new Date(record.endsAt).getTime() - new Date(record.startsAt).getTime()) / 60_000,
            ),
            calendarSyncStatus: 'sync_pending',
          };
          const updatedConsultation = { ...consultation, startsAt: record.startsAt };
          const nextState: ConsultationState = {
            appointments: appointments.map((item) =>
              item.id === appointment.id ? updatedAppointment : item,
            ),
            consultations: consultations.map((item) =>
              item.id === consultation.id ? updatedConsultation : item,
            ),
          };
          currentState.current = nextState;
          setState(nextState);
          return { ok: true, appointment: updatedAppointment, consultation: updatedConsultation };
        } catch (error) {
          return operationError('invalid', getErrorMessage(error));
        }
      }

      const normalizedStartsAt = startDate.toISOString();
      const updatedAppointment: Appointment = {
        ...appointment,
        startsAt: normalizedStartsAt,
        durationMinutes: input.durationMinutes,
        calendarSyncStatus: 'sync_pending',
        reminderStatus: appointment.reminderStatus === 'scheduled'
          ? 'not_scheduled'
          : appointment.reminderStatus,
      };
      const updatedConsultation: Consultation = {
        ...consultation,
        startsAt: normalizedStartsAt,
      };
      const nextState: ConsultationState = {
        appointments: appointments.map((item) =>
          item.id === appointment.id ? updatedAppointment : item,
        ),
        consultations: consultations.map((item) =>
          item.id === consultation.id ? updatedConsultation : item,
        ),
      };

      currentState.current = nextState;
      setState(nextState);
      return {
        ok: true,
        appointment: updatedAppointment,
        consultation: updatedConsultation,
      };
    },
    [hasSession],
  );

  const cancelAppointment = useCallback(
    async (appointmentId: string): Promise<AppointmentOperationResult> => {
      const { appointments, consultations } = currentState.current;
      const appointment = appointments.find((item) => item.id === appointmentId);
      if (!appointment) {
        return operationError('not_found', 'No se encontró el turno solicitado.');
      }
      if (appointment.status === 'attended') {
        return operationError('not_reserved', 'Un turno atendido no se puede cancelar.');
      }

      const consultation = consultations.find(
        (item) => item.id === appointment.consultationId
          && item.appointmentId === appointment.id,
      );
      if (!consultation) {
        return operationError('invalid', 'El turno no tiene una consulta vinculada válida.');
      }

      if (hasSession) {
        try {
          await updateAppointmentRequest(appointment.id, { status: 'cancelled' });
          const updatedAppointment: Appointment = {
            ...appointment,
            status: 'cancelled',
            calendarSyncStatus: 'sync_pending',
            reminderStatus: appointment.reminderStatus === 'scheduled'
              ? 'cancelled'
              : appointment.reminderStatus,
          };
          const updatedConsultation = { ...consultation, status: 'cancelled' as const };
          const nextState: ConsultationState = {
            appointments: appointments.map((item) =>
              item.id === appointment.id ? updatedAppointment : item,
            ),
            consultations: consultations.map((item) =>
              item.id === consultation.id ? updatedConsultation : item,
            ),
          };
          currentState.current = nextState;
          setState(nextState);
          return { ok: true, appointment: updatedAppointment, consultation: updatedConsultation };
        } catch (error) {
          return operationError('invalid', getErrorMessage(error));
        }
      }

      const updatedAppointment: Appointment = {
        ...appointment,
        status: 'cancelled',
        calendarSyncStatus: 'sync_pending',
        reminderStatus: appointment.reminderStatus === 'scheduled'
          ? 'cancelled'
          : appointment.reminderStatus,
      };
      const updatedConsultation: Consultation = { ...consultation, status: 'cancelled' };
      const nextState: ConsultationState = {
        appointments: appointments.map((item) =>
          item.id === appointment.id ? updatedAppointment : item,
        ),
        consultations: consultations.map((item) =>
          item.id === consultation.id ? updatedConsultation : item,
        ),
      };

      currentState.current = nextState;
      setState(nextState);
      return {
        ok: true,
        appointment: updatedAppointment,
        consultation: updatedConsultation,
      };
    },
    [hasSession],
  );

  const completeAppointment = useCallback(
    async (
      appointmentId: string,
      notes: CompleteAppointmentInput,
    ): Promise<AppointmentOperationResult> => {
      const { appointments, consultations } = currentState.current;
      const appointment = appointments.find((item) => item.id === appointmentId);
      if (!appointment) {
        return operationError('not_found', 'No se encontró el turno solicitado.');
      }
      if (appointment.status !== 'reserved') {
        return operationError('not_reserved', 'Solo se pueden marcar como atendidos turnos reservados.');
      }

      const consultation = consultations.find(
        (item) => item.id === appointment.consultationId
          && item.appointmentId === appointment.id,
      );
      if (!consultation) {
        return operationError('invalid', 'El turno no tiene una consulta vinculada válida.');
      }

      if (hasSession) {
        try {
          const record = await updateAppointmentRequest(appointment.id, {
            status: 'attended',
            evolution: notes.evolution.trim(),
            indications: notes.indications.trim(),
            observations: notes.observations.trim(),
            weightKg: notes.weightKg,
            heightCm: notes.heightCm,
            waistCm: notes.waistCm,
            measurementObservations: notes.measurementObservations.trim(),
          });
          const updatedAppointment: Appointment = {
            ...appointment,
            status: 'attended',
            calendarSyncStatus: 'sync_pending',
            reminderStatus: appointment.reminderStatus === 'scheduled'
              ? 'cancelled'
              : appointment.reminderStatus,
          };
          const updatedConsultation: Consultation = {
            ...consultation,
            status: 'completed',
            startsAt: record.startsAt,
            evolution: notes.evolution.trim(),
            indications: notes.indications.trim(),
            observations: notes.observations.trim(),
          };
          const nextState: ConsultationState = {
            appointments: appointments.map((item) =>
              item.id === appointment.id ? updatedAppointment : item,
            ),
            consultations: consultations.map((item) =>
              item.id === consultation.id ? updatedConsultation : item,
            ),
          };
          currentState.current = nextState;
          setState(nextState);
          return { ok: true, appointment: updatedAppointment, consultation: updatedConsultation };
        } catch (error) {
          return operationError('invalid', getErrorMessage(error));
        }
      }

      const updatedAppointment: Appointment = {
        ...appointment,
        status: 'attended',
        calendarSyncStatus: 'sync_pending',
        reminderStatus: appointment.reminderStatus === 'scheduled'
          ? 'cancelled'
          : appointment.reminderStatus,
      };
      const updatedConsultation: Consultation = {
        ...consultation,
        status: 'completed',
        evolution: notes.evolution.trim(),
        indications: notes.indications.trim(),
        observations: notes.observations.trim(),
      };
      const nextState: ConsultationState = {
        appointments: appointments.map((item) =>
          item.id === appointment.id ? updatedAppointment : item,
        ),
        consultations: consultations.map((item) =>
          item.id === consultation.id ? updatedConsultation : item,
        ),
      };

      currentState.current = nextState;
      setState(nextState);
      return {
        ok: true,
        appointment: updatedAppointment,
        consultation: updatedConsultation,
      };
    },
    [hasSession],
  );

  const value = useMemo(
    () => ({
      consultations: state.consultations,
      appointments: state.appointments,
      appointmentsLoadError,
      createConsultation,
      createAppointment,
      rescheduleAppointment,
      cancelAppointment,
      completeAppointment,
    }),
    [
      state,
      appointmentsLoadError,
      createConsultation,
      createAppointment,
      rescheduleAppointment,
      cancelAppointment,
      completeAppointment,
    ],
  );

  return (
    <ConsultationContext.Provider value={value}>
      {children}
    </ConsultationContext.Provider>
  );
}
