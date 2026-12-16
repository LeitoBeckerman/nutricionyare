const { spawnSync } = require('node:child_process');
const { existsSync } = require('node:fs');
const { resolve } = require('node:path');
const dotenv = require('dotenv');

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

const prismaCli = resolve(projectRoot, 'node_modules', 'prisma', 'build', 'index.js');
const result = spawnSync(process.execPath, [prismaCli, ...process.argv.slice(2)], {
  cwd: backendDirectory,
  env: process.env,
  stdio: 'inherit',
});

if (result.error) {
  throw result.error;
}
process.exitCode = result.status ?? 1;
