export interface ApplicationConfiguration {
  port: number;
  frontendUrl: string;
  defaultProfessionalId?: number;
}

export function configuration(): ApplicationConfiguration {
  const defaultProfessionalId = process.env.DEFAULT_PROFESSIONAL_ID;
  return {
    port: Number(process.env.PORT ?? 3000),
    frontendUrl: process.env.FRONTEND_URL ?? 'http://localhost:5173',
    ...(defaultProfessionalId
      ? { defaultProfessionalId: Number(defaultProfessionalId) }
      : {}),
  };
}
