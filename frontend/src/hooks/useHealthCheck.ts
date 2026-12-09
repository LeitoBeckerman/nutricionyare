import { useState } from 'react';
import { getHealth } from '../services/healthService';
import type { HealthStatus } from '../types/health';
import { getErrorMessage } from '../utils/getErrorMessage';

interface HealthCheckState {
  result: HealthStatus | null;
  error: string | null;
  isChecking: boolean;
}

export function useHealthCheck() {
  const [state, setState] = useState<HealthCheckState>({
    result: null,
    error: null,
    isChecking: false,
  });

  async function check(): Promise<void> {
    setState({ result: null, error: null, isChecking: true });

    try {
      const result = await getHealth();
      setState({ result, error: null, isChecking: false });
    } catch (error: unknown) {
      setState({ result: null, error: getErrorMessage(error), isChecking: false });
    }
  }

  return { ...state, check };
}
