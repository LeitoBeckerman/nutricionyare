# PostgreSQL y Prisma

La API de pacientes usa Prisma para consultar y guardar los datos de la tabla `pacientes` definida en `schema.sql`. El ID se genera en PostgreSQL. Como la app todavía no tiene autenticación, cada operación se limita al profesional indicado por `DEFAULT_PROFESSIONAL_ID`.

## Preparar PostgreSQL local

1. Instalar PostgreSQL y crear una base, por ejemplo `nutricion_app`.
2. Aplicar el esquema de tablas del repositorio con `psql -v ON_ERROR_STOP=1 -d nutricion_app -f schema.sql` (o confirmar que el esquema equivalente ya está instalado).
3. Copiar `backend/.env.development.example` a `backend/.env` para que Nest y Prisma lean `DATABASE_URL`.
4. Configurar `DATABASE_URL` en formato:

   ```text
   postgresql://USUARIO:CONTRASENA@localhost:5432/nutricion_app?schema=public
   ```

5. Obtener el ID de un profesional existente en `profesionales` y establecerlo como `DEFAULT_PROFESSIONAL_ID` en `backend/.env`. No inventar el ID: la relación de pacientes tiene una clave foránea obligatoria.
6. Generar el cliente Prisma con `npm run db:generate` y reiniciar el backend.

La app registra los campos de la tabla: nombre, apellido, DNI, fecha de nacimiento, sexo, email, teléfono, dirección y observaciones. El ID, estado y marcas de tiempo son administrados por la base de datos. Para revisar los registros guardados se puede consultar `SELECT * FROM pacientes WHERE profesional_id = <id> ORDER BY id;`.

Las credenciales de ejemplo son marcadores: reemplazarlos localmente y no subir `.env`.

El backend puede iniciar sin PostgreSQL, pero los endpoints de pacientes necesitan una base disponible y un `DEFAULT_PROFESSIONAL_ID` válido.

## Desarrollo, testing y producción

Usar bases de datos y variables separadas para cada entorno. La configuración de prueba no debe apuntar a producción. Para producción, inyectar `DATABASE_URL` desde el mecanismo seguro del proveedor de despliegue y restringir la red de la instancia PostgreSQL al backend.

## Amazon RDS

Para RDS, configurar `DATABASE_URL` con el endpoint DNS, puerto, nombre de base y credenciales del entorno de producción. Si el servidor exige TLS, aplicar los parámetros TLS documentados para la versión de PostgreSQL/Prisma usada y validar el certificado; no desactivar la verificación TLS como solución permanente. No guardar claves ni endpoints sensibles en el código. Se recomienda AWS Secrets Manager o un mecanismo equivalente de gestión de secretos.

El servidor web no crea ni modifica el esquema al arrancar. Aplicar los cambios del esquema mediante un proceso controlado antes de desplegar la API.
