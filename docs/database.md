# PostgreSQL y Prisma

La API usa Prisma para consultar y guardar pacientes y turnos del esquema en `schema.sql`. El alta y login de profesionales emiten un JWT; las rutas privadas toman el ID profesional del token y no del cliente.

## Preparar PostgreSQL local

1. Instalar PostgreSQL y crear una base, por ejemplo `nutricion_app`.
2. Aplicar el esquema de tablas del repositorio con `psql -v ON_ERROR_STOP=1 -d nutricion_app -f schema.sql` (o confirmar que el esquema equivalente ya está instalado).
3. Copiar `.env.example` a `.env` en la raíz del repositorio para que Nest y Prisma lean la misma configuración.
4. Configurar `DATABASE_URL` en formato:

   ```text
   postgresql://USUARIO:CONTRASENA@localhost:5432/nutricion_app?schema=public
   ```

5. Configurar `JWT_SECRET` con una cadena aleatoria de al menos 32 caracteres en el `.env` raíz.
6. Generar el cliente Prisma con `npm run db:generate` y verificar la conexión y las tablas con `npm run db:check`.

La app registra los campos de la tabla: nombre, apellido, DNI, fecha de nacimiento, sexo, email, teléfono, dirección y observaciones. El ID, estado y marcas de tiempo son administrados por la base de datos. Para revisar los registros guardados se puede consultar `SELECT * FROM pacientes WHERE profesional_id = <id> ORDER BY id;`.

Las credenciales de ejemplo son marcadores: reemplazarlos localmente y no subir archivos `.env`. En desarrollo, Nest y Prisma cargan `.env.development` (si existe) o `.env` desde la raíz; en test y producción solo cargan `.env.test` o `.env.production`, respectivamente. Esto evita que pruebas o despliegues recurran por accidente a las credenciales locales de RDS. Prisma CLI carga esos archivos mediante `backend/scripts/prisma.cjs`.

El registro/login y los endpoints privados necesitan una base disponible. Los pacientes y turnos se asocian al profesional autenticado. Configurar `JWT_SECRET` como variable del entorno en producción; no usar la clave de ejemplo de desarrollo.

## Desarrollo, testing y producción

Usar bases de datos y variables separadas para cada entorno. La configuración de prueba no debe apuntar a producción. Para producción, inyectar `DATABASE_URL` desde el mecanismo seguro del proveedor de despliegue y restringir la red de la instancia PostgreSQL al backend.

## Amazon RDS

Para RDS, `DATABASE_URL` debe incluir `sslmode=verify-full` y `sslrootcert` con la ruta absoluta al `global-bundle.pem`. Si ya tienes `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` y `DB_SSL_CA` en el `.env` raíz, derivar `DATABASE_URL` de esos valores codificando usuario, contraseña, nombre y ruta como componentes URL. La ruta relativa `global-bundle.pem` se resuelve desde la raíz del repositorio. Validar el certificado; no desactivar la verificación TLS como solución. No guardar claves fuera del `.env` ignorado o del gestor de secretos.

El servidor web no crea ni modifica el esquema al arrancar. Aplicar los cambios del esquema mediante un proceso controlado antes de desplegar la API.
