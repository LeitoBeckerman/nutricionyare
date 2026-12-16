const { existsSync } = require('node:fs');
const { resolve } = require('node:path');
const dotenv = require('dotenv');
const { PrismaClient } = require('@prisma/client');

const backendDirectory = resolve(__dirname, '..');
const projectRoot = resolve(backendDirectory, '..');
const environment = process.env.NODE_ENV || 'development';
const rootEnvPaths = environment === 'development'
  ? [resolve(projectRoot, '.env.development'), resolve(projectRoot, '.env')]
  : [resolve(projectRoot, `.env.${environment}`)];
const availableEnvPaths = rootEnvPaths.filter(existsSync);

if (availableEnvPaths.length === 0) {
  throw new Error(`No se encontró un archivo de configuración raíz para NODE_ENV=${environment}.`);
}

dotenv.config({ path: availableEnvPaths, override: false });

const prisma = new PrismaClient();

async function checkDatabase() {
  try {
    const [tables] = await prisma.$queryRaw`
      SELECT
        to_regclass('public.profesionales') IS NOT NULL AS profesionales,
        to_regclass('public.pacientes') IS NOT NULL AS pacientes,
        to_regclass('public.agenda') IS NOT NULL AS agenda
    `;
    const missingTables = Object.entries(tables)
      .filter(([, exists]) => !exists)
      .map(([table]) => table);

    if (missingTables.length > 0) {
      throw new Error(`Faltan tablas requeridas: ${missingTables.join(', ')}.`);
    }

    console.log('Conexión Prisma/RDS correcta; tablas profesionales, pacientes y agenda disponibles.');
  } catch (error) {
    const errorType = error instanceof Error ? error.name : 'DatabaseError';
    const errorCode = (
      typeof error === 'object'
      && error !== null
      && 'code' in error
      && typeof error.code === 'string'
    ) ? ` (${error.code})` : '';
    console.error(
      `Falló la conexión Prisma/RDS: ${errorType}${errorCode}. `
      + 'Revisá DATABASE_URL, acceso de red al RDS, TLS y DB_SSL_CA. Se omitieron detalles sensibles.',
    );
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}

void checkDatabase();
