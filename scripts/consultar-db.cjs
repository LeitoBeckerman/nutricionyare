const { existsSync } = require('node:fs');
const { resolve } = require('node:path');
const { Client } = require('pg');
const dotenv = require('dotenv');

const projectRoot = resolve(__dirname, '..');
const environment = process.env.NODE_ENV || 'development';
const envPaths = environment === 'development'
  ? [resolve(projectRoot, '.env.development'), resolve(projectRoot, '.env')]
  : [resolve(projectRoot, `.env.${environment}`)];
const availableEnvPaths = envPaths.filter(existsSync);

if (availableEnvPaths.length === 0) {
  throw new Error(`No se encontró un archivo .env raíz para NODE_ENV=${environment}.`);
}

dotenv.config({ path: availableEnvPaths, override: false });

const safeQueries = {
  profesionales: `
    SELECT id, nombre, apellido, email, matricula_profesional, activo, created_at
    FROM public.profesionales
    ORDER BY id DESC
    LIMIT $1
  `,
  pacientes: `
    SELECT
      id, profesional_id, nombre, apellido, dni, fecha_nacimiento,
      sexo, email, telefono, activo, created_at
    FROM public.pacientes
    ORDER BY id DESC
    LIMIT $1
  `,
};

function getQuerySelection(args) {
  const [table = 'all', rawLimit = '50'] = args;
  const limit = Number(rawLimit);
  if (!Number.isInteger(limit) || limit < 1 || limit > 200) {
    throw new Error('El límite debe ser un entero entre 1 y 200.');
  }
  if (table !== 'all' && !Object.hasOwn(safeQueries, table)) {
    throw new Error('Tabla inválida. Opciones: profesionales, pacientes o all.');
  }

  const tables = table === 'all' ? Object.keys(safeQueries) : [table];
  return { limit, tables };
}

function getConnectionString() {
  if (!process.env.DATABASE_URL) {
    throw new Error('Falta DATABASE_URL en el archivo .env raíz.');
  }

  const url = new URL(process.env.DATABASE_URL);
  if (!['postgres:', 'postgresql:'].includes(url.protocol)) {
    throw new Error('DATABASE_URL debe usar el protocolo PostgreSQL.');
  }

  const caSetting = process.env.DB_SSL_CA;
  const caPath = caSetting
    ? resolve(projectRoot, caSetting)
    : url.searchParams.get('sslrootcert');
  if (!caPath || !existsSync(caPath)) {
    throw new Error('No se encuentra el certificado CA indicado por DB_SSL_CA o sslrootcert.');
  }

  url.searchParams.set('sslmode', 'verify-full');
  url.searchParams.set('sslrootcert', caPath.replace(/\\/g, '/'));
  return url.toString();
}

function describeError(error) {
  const code = (
    typeof error === 'object'
    && error !== null
    && 'code' in error
    && typeof error.code === 'string'
  ) ? error.code : 'DB_ERROR';
  const message = error instanceof Error
    ? error.message.replace(/postgres(?:ql)?:\/\/\S+/gi, 'postgresql://<redacted>')
    : 'Error desconocido';
  return `[${code}] ${message}`;
}

async function main() {
  const { limit, tables } = getQuerySelection(process.argv.slice(2));
  const connectionString = getConnectionString();
  const client = new Client({
    connectionString,
    connectionTimeoutMillis: 8_000,
    query_timeout: 12_000,
    statement_timeout: 10_000,
    keepAlive: true,
  });
  let connected = false;

  try {
    await client.connect();
    connected = true;
    for (const table of tables) {
      const { rows } = await client.query(safeQueries[table], [limit]);
      console.log(`\n${table}: ${rows.length} registro(s), máximo ${limit}`);
      console.table(rows);
    }
  } catch (error) {
    console.error(`No se pudo consultar PostgreSQL: ${describeError(error)}`);
    console.error('Revisá DATABASE_URL, acceso de red al RDS y el certificado SSL.');
    process.exitCode = 1;
  } finally {
    if (connected) await client.end();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : 'Error de configuración desconocido.');
  process.exitCode = 1;
});
