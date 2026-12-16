import { api } from '../../services/api';

export interface ProfessionalCredentials {
  email: string;
  password: string;
}

export interface ProfessionalRegistration extends ProfessionalCredentials {
  nombre: string;
  apellido: string;
  matricula_profesional: string;
}

export interface ProfessionalSession {
  accessToken: string;
  professional: {
    id: string;
    nombre: string;
    apellido: string;
    email: string;
  };
}

export async function loginProfessional(
  credentials: ProfessionalCredentials,
): Promise<ProfessionalSession> {
  const response = await api.post<ProfessionalSession>('/auth/login', credentials);
  return response.data;
}

export async function registerProfessional(
  professional: ProfessionalRegistration,
): Promise<{ message: string }> {
  const response = await api.post<{ message: string }>('/auth/register', professional);
  return response.data;
}
