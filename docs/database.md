# PostgreSQL y Prisma

La API usa Prisma para consultar y guardar pacientes, agenda, consultas, mediciones, antecedentes, planes y plantillas del esquema en `schema.sql`. El alta y login de profesionales emiten un JWT; las rutas privadas toman el ID profesional del token y no del cliente.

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

La app registra los campos de la tabla: nombre, apellido, DNI, fecha de nacimiento, sexo, email, teléfono, dirección y observaciones. El ID, estado y marcas de tiempo son administrados por la base de datos. Consultas clínicas futuras crean la fila de `agenda` y la fila vinculada de `consultas` en una transacción; las consultas pasadas se guardan en `consultas`. Mediciones, antecedentes y planes se validan contra el paciente del profesional autenticado. Los detalles de cada plan y plantilla se escriben junto a su cabecera en una operación transaccional.

## Persistencia clínica

Las rutas privadas disponibles son:

- `GET/POST /api/appointments` y `PATCH /api/appointments/:id`
- `GET/POST /api/consultations`
- `GET/POST /api/patients/:patientId/measurements`
- `GET/POST /api/patients/:patientId/antecedents`
- `GET/POST /api/plans` (`GET` admite `?patientId=<id>`)
- `GET/POST/PATCH/DELETE /api/plan-templates`

En todos los endpoints el `profesional_id` se toma del JWT. Los datos no se envían a PostgreSQL si falla la API, y el frontend informa el error en lugar de simular un guardado.

Para una base ya creada con una versión anterior de `schema.sql`, aplicar el script actualizado, que agrega las columnas faltantes sin borrar registros:

```powershell
psql -v ON_ERROR_STOP=1 -d nutricion_app -f schema.sql
```

El mismo cambio aditivo está en `backend/prisma/migrations/20261216200000_add_plan_metadata/migration.sql`. Como las bases existentes se inicializaron con `schema.sql` y no tienen una migración inicial de Prisma, ejecutar el siguiente comando después de aplicar el esquema actualizado; así se registra el historial sin volver a crear tablas:

```powershell
Set-Location backend
node scripts\prisma.cjs migrate resolve --applied 20261216200000_add_plan_metadata
```

En adelante `npm run prisma:deploy` puede aplicar las migraciones Prisma pendientes. El esquema inicial de tablas sigue definido por `schema.sql`.

Para verificar la persistencia, iniciar sesión con un profesional, registrar una consulta y revisar las filas asociadas al ID del paciente:

```sql
SELECT id, profesional_id, paciente_id, agenda_id, fecha_consulta, motivo_consulta
FROM consultas
WHERE profesional_id = <profesional_id>
ORDER BY id DESC;

SELECT id, profesional_id, paciente_id, fecha_hora_inicio, fecha_hora_fin, estado, motivo
FROM agenda
WHERE profesional_id = <profesional_id>
ORDER BY id DESC;

SELECT id, paciente_id, profesional_id, fecha_medicion, peso, altura, imc
FROM mediciones
WHERE profesional_id = <profesional_id>
ORDER BY id DESC;

SELECT id, paciente_id, profesional_id, tipo, descripcion, fecha_registro
FROM antecedentes_paciente
WHERE profesional_id = <profesional_id>
ORDER BY id DESC;

SELECT p.id, p.paciente_id, p.profesional_id, p.nombre, d.tipo_comida, d.orden
FROM planes_alimentarios p
LEFT JOIN plan_detalles d ON d.plan_id = p.id
WHERE p.profesional_id = <profesional_id>
ORDER BY p.id DESC, d.orden;
```

Las credenciales de ejemplo son marcadores: reemplazarlos localmente y no subir archivos `.env`. En desarrollo, Nest y Prisma cargan `.env.development` (si existe) o `.env` desde la raíz; en test y producción solo cargan `.env.test` o `.env.production`, respectivamente. Esto evita que pruebas o despliegues recurran por accidente a las credenciales locales de RDS. Prisma CLI carga esos archivos mediante `backend/scripts/prisma.cjs`.

El registro/login y los endpoints privados necesitan una base disponible. Los pacientes y turnos se asocian al profesional autenticado. Configurar `JWT_SECRET` como variable del entorno en producción; no usar la clave de ejemplo de desarrollo.

## Desarrollo, testing y producción

Usar bases de datos y variables separadas para cada entorno. La configuración de prueba no debe apuntar a producción. Para producción, inyectar `DATABASE_URL` desde el mecanismo seguro del proveedor de despliegue y restringir la red de la instancia PostgreSQL al backend.

## Amazon RDS

Para RDS, `DATABASE_URL` debe incluir `sslmode=verify-full` y `sslrootcert` con la ruta absoluta al `global-bundle.pem`. Si ya tienes `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` y `DB_SSL_CA` en el `.env` raíz, derivar `DATABASE_URL` de esos valores codificando usuario, contraseña, nombre y ruta como componentes URL. La ruta relativa `global-bundle.pem` se resuelve desde la raíz del repositorio. Validar el certificado; no desactivar la verificación TLS como solución. No guardar claves fuera del `.env` ignorado o del gestor de secretos.

El servidor web no crea ni modifica el esquema al arrancar. Aplicar los cambios del esquema mediante un proceso controlado antes de desplegar la API.
