import { useContext } from 'react';
import { ConsultationContext } from './ConsultationContext';

export function useConsultations() {
  const context = useContext(ConsultationContext);
  if (!context) {
    throw new Error('useConsultations debe usarse dentro de ConsultationProvider.');
  }
  return context;
}
