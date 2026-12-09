export interface ApplicationConfiguration {
  port: number;
  frontendUrl: string;
}

export function configuration(): ApplicationConfiguration {
  return {
    port: Number(process.env.PORT ?? 3000),
    frontendUrl: process.env.FRONTEND_URL ?? 'http://localhost:5173',
  };
}
