import { createContext } from 'react';
import type {
  ProfessionalCredentials,
  ProfessionalRegistration,
  ProfessionalSession,
} from './authService';

export interface AuthContextValue {
  session: ProfessionalSession | null;
  isAuthenticated: boolean;
  login: (credentials: ProfessionalCredentials) => Promise<void>;
  register: (professional: ProfessionalRegistration) => Promise<string>;
  logout: () => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
