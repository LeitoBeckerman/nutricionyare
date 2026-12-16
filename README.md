# Nutricion-App

Monorepo para una aplicación de gestión de consultorio nutricional. El frontend React y la API NestJS se ejecutan como paquetes independientes. El backend puede iniciar sin PostgreSQL, pero el registro y listado de pacientes requieren que la base esté configurada.

## Requisitos

- Node.js 22.12 o posterior (línea 22 LTS).
- npm 10 o posterior.
- PostgreSQL local solo cuando se empiecen a utilizar funciones de base de datos.

Docker no es necesario ni se utiliza en esta etapa.

## Instalación y desarrollo

Desde la raíz del proyecto:

```powershell
npm install
npm run dev
```

- Frontend Vite: <http://localhost:5173>
- API NestJS: <http://localhost:3000/api/health>

La página de inicio incluye un control para verificar la comunicación con el endpoint de salud. La API y el frontend pueden arrancar sin que PostgreSQL esté instalado.

## Comandos

| Comando               | Uso                                                                          |
| --------------------- | ---------------------------------------------------------------------------- |
| `npm run dev`         | Inicia frontend y backend en paralelo.                                       |
| `npm run build`       | Compila ambos workspaces.                                                    |
| `npm run lint`        | Ejecuta ESLint en frontend y backend.                                        |
| `npm test`            | Ejecuta las pruebas de ambos workspaces.                                     |
| `npm run format`      | Formatea los archivos compatibles con Prettier.                              |
| `npm run db:generate` | Genera el cliente Prisma a partir del esquema.                               |
| `npm run db:migrate`  | Crea/aplica migraciones en desarrollo; requiere PostgreSQL y `DATABASE_URL`. |
| `npm run db:deploy`   | Aplica migraciones existentes; requiere PostgreSQL y `DATABASE_URL`.         |

No hay comandos `db:up`/`db:down`: se agregarán cuando se incorpore Docker o se elija otra forma de administrar la base local.

## Variables de entorno

Los ejemplos backend están en `.env.example`, `.env.test.example` y `.env.production.example`; Nest y Prisma cargan el `.env` correspondiente desde la raíz del repositorio, independientemente de la carpeta desde la que se inicien. Test y producción no usan el `.env` local como fallback. Vite mantiene sus propias plantillas en `frontend/`. Los archivos `.env` reales están ignorados por Git. No incluir secretos en el repositorio.

- `VITE_API_URL`: URL base de la API; por defecto `http://localhost:3000/api`.
- `PORT`: puerto de la API; por defecto `3000`.
- `FRONTEND_URL`: origen permitido por CORS; por defecto `http://localhost:5173`.
- `DATABASE_URL`: conexión PostgreSQL usada por Prisma cuando se invoque una operación de base de datos.
- `JWT_SECRET`: secreto aleatorio de al menos 32 caracteres para firmar tokens de sesión.

Para desarrollo local, `DATABASE_URL` puede apuntar a una base PostgreSQL local. Para RDS, conserva las credenciales de `DB_*` y establece en el `.env` raíz un `DATABASE_URL` con usuario y contraseña codificados como URL, `sslmode=verify-full` y `sslrootcert` apuntando a `global-bundle.pem`. Aplicar [schema.sql](schema.sql), configurar un `JWT_SECRET` local aleatorio y generar el cliente Prisma con `npm run db:generate`. Para testing y producción, configurar valores separados en el entorno de ejecución y no usar la base productiva en pruebas. Consultar [la guía de base de datos](docs/database.md).

La aplicación inicia en `/login`; el alta de profesionales está disponible desde la pantalla de acceso. Los profesionales pueden registrar su cuenta, iniciar sesión y gestionar pacientes asociados a su propio ID. Las rutas privadas requieren un JWT de ocho horas enviado como `Bearer`.

## Estructura

- `frontend/`: React, TypeScript, Vite, Router, cliente HTTP y estilos.
- `backend/`: API REST NestJS, módulos por funcionalidad y Prisma.
- `docs/`: decisiones de arquitectura y guía de conexión a PostgreSQL/RDS.
- `.github/workflows/`: verificaciones automatizadas de compilación, lint y tests.

## Verificación rápida

```powershell
npm run lint
npm test
npm run build
```

Con `npm run dev` activo, abrir <http://localhost:5173> y pulsar **Probar conexión con la API**. También se puede comprobar la API directamente:

```powershell
Invoke-RestMethod http://localhost:3000/api/health
```

## GitHub

El workflow de GitHub Actions ejecuta instalación reproducible, generación del cliente Prisma, lint, pruebas y compilación en cada push y pull request. Para publicar el repositorio, crear un repositorio remoto en GitHub y agregarlo con `git remote add origin <URL>`.
