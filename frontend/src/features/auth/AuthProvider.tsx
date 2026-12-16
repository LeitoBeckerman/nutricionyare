import { useCallback, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { AuthContext } from './AuthContext';
import {
  loginProfessional,
  registerProfessional,
} from './authService';
import type {
  ProfessionalCredentials,
  ProfessionalRegistration,
  ProfessionalSession,
} from './authService';

const SESSION_KEY = 'nutriquenta_session';

function readSession(): ProfessionalSession | null {
  try {
    const storedSession = window.sessionStorage.getItem(SESSION_KEY);
    if (!storedSession) return null;
    const candidate: unknown = JSON.parse(storedSession);
    if (
      typeof candidate === 'object'
      && candidate !== null
      && 'accessToken' in candidate
      && typeof candidate.accessToken === 'string'
      && 'professional' in candidate
      && typeof candidate.professional === 'object'
      && candidate.professional !== null
      && 'id' in candidate.professional
      && 'nombre' in candidate.professional
      && 'apellido' in candidate.professional
      && 'email' in candidate.professional
      && typeof candidate.professional.id === 'string'
      && typeof candidate.professional.nombre === 'string'
      && typeof candidate.professional.apellido === 'string'
      && typeof candidate.professional.email === 'string'
    ) {
      return candidate as ProfessionalSession;
    }
    window.sessionStorage.removeItem(SESSION_KEY);
    return null;
  } catch {
    window.sessionStorage.removeItem(SESSION_KEY);
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<ProfessionalSession | null>(readSession);

  const logout = useCallback(() => {
    window.sessionStorage.removeItem(SESSION_KEY);
    setSession(null);
  }, []);

  const login = useCallback(async (credentials: ProfessionalCredentials) => {
    const nextSession = await loginProfessional(credentials);
    window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(nextSession));
    setSession(nextSession);
  }, []);

  const register = useCallback(async (professional: ProfessionalRegistration) => {
    const result = await registerProfessional(professional);
    return result.message;
  }, []);

  useEffect(() => {
    window.addEventListener('nutriquenta:session-expired', logout);
    return () => window.removeEventListener('nutriquenta:session-expired', logout);
  }, [logout]);

  const value = useMemo(
    () => ({
      session,
      isAuthenticated: session !== null,
      login,
      register,
      logout,
    }),
    [session, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
