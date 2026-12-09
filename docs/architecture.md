# Arquitectura inicial

El proyecto utiliza npm workspaces para mantener aplicaciones separadas en un único repositorio:

- `frontend/`: SPA React + TypeScript. React Router resuelve navegación; los servicios Axios encapsulan llamadas HTTP y los tipos compartidos con la UI se mantienen dentro del frontend.
- `backend/`: API REST NestJS + TypeScript. Los módulos de autenticación, pacientes, consultas y turnos están separados. Los controladores y servicios están preparados, sin reglas de negocio ni autenticación implementadas.
- `backend/prisma/`: esquema de PostgreSQL y futuras migraciones. El cliente Prisma está encapsulado en un módulo de infraestructura.
- `docs/`: documentación técnica y configuración operativa.

La UI llama a `/api/health` para verificar el transporte. El endpoint de salud solo confirma que el proceso HTTP responde; no intenta conectarse a PostgreSQL. Prisma tampoco se conecta durante el bootstrap. Esto permite iniciar el backend antes de instalar o configurar PostgreSQL.

## Límites entre capas

El navegador nunca se conecta directamente a PostgreSQL. Las solicitudes de UI pasan por Axios al backend; los módulos del backend serán responsables de validación, autorización y acceso a datos cuando se implementen funcionalidades.

No se definieron campos para pacientes, citas ni consultas en Prisma: esos modelos deben acordarse antes de crear tablas o migraciones.

## Entornos

Los valores se inyectan mediante variables de entorno. Desarrollo local usa `.env` ignorados por Git; testing configura su entorno de prueba de forma independiente; producción debe recibir configuración desde el entorno de despliegue. Para RDS, el backend consume `DATABASE_URL` sin depender de una región o endpoint codificado.
