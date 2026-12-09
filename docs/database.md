# PostgreSQL y Prisma

Prisma está configurado con el proveedor PostgreSQL y sin modelos de dominio. No se crean tablas ni se conecta a la base durante el arranque de NestJS.

## Preparar PostgreSQL local

1. Instalar PostgreSQL y crear una base vacía, por ejemplo `nutricion_app`.
2. Copiar `backend/.env.development.example` a `backend/.env` para que Prisma CLI y Nest lean `DATABASE_URL`.
3. Configurar `DATABASE_URL` en formato:

   ```text
   postgresql://USUARIO:CONTRASENA@localhost:5432/nutricion_app?schema=public
   ```

4. Cuando existan modelos aprobados, definirlos en `backend/prisma/schema.prisma` y ejecutar `npm run db:migrate` desde la raíz.

Las credenciales de ejemplo son marcadores: reemplazarlos localmente y no subir `.env`.

## Desarrollo, testing y producción

Usar bases de datos y variables separadas para cada entorno. La configuración de prueba no debe apuntar a producción. Para producción, inyectar `DATABASE_URL` desde el mecanismo seguro del proveedor de despliegue y restringir la red de la instancia PostgreSQL al backend.

## Amazon RDS

Para RDS, configurar `DATABASE_URL` con el endpoint DNS, puerto, nombre de base y credenciales del entorno de producción. Si el servidor exige TLS, aplicar los parámetros TLS documentados para la versión de PostgreSQL/Prisma usada y validar el certificado; no desactivar la verificación TLS como solución permanente. No guardar claves ni endpoints sensibles en el código. Se recomienda AWS Secrets Manager o un mecanismo equivalente de gestión de secretos.

Las migraciones se aplican desde un proceso controlado de despliegue con `npm run db:deploy`; el servidor web no crea ni modifica el esquema al arrancar.
