import { useContext } from 'react';
import { PatientContext } from './PatientContext';

export function usePatients() {
  const context = useContext(PatientContext);
  if (!context) {
    throw new Error('usePatients debe usarse dentro de PatientProvider.');
  }
  return context;
}
