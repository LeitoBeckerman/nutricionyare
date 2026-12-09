import { useContext } from 'react';
import { PlanContext } from './PlanContext';

export function usePlans() {
  const context = useContext(PlanContext);
  if (!context) {
    throw new Error('usePlans debe utilizarse dentro de PlanProvider.');
  }
  return context;
}
