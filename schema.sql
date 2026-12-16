-- =============================================================================
-- NutriQuenta - schema.sql
-- PostgreSQL 18
-- Ejecutar con: psql -v ON_ERROR_STOP=1 -d <base> -f schema.sql
-- =============================================================================

BEGIN;

-- -----------------------------------------------------------------------------
-- Función genérica para actualizar updated_at
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- -----------------------------------------------------------------------------
-- 1. profesionales
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS profesionales (
    id                    BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nombre                VARCHAR(100) NOT NULL,
    apellido              VARCHAR(100) NOT NULL,
    email                 VARCHAR(150) NOT NULL,
    password_hash         VARCHAR(255) NOT NULL,
    matricula_profesional VARCHAR(50),
    activo                BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at            TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at            TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_profesionales_email UNIQUE (email),
    CONSTRAINT uq_profesionales_matricula UNIQUE (matricula_profesional)
);

-- -----------------------------------------------------------------------------
-- 2. pacientes
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS pacientes (
    id               BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    profesional_id   BIGINT       NOT NULL,
    nombre           VARCHAR(100) NOT NULL,
    apellido         VARCHAR(100) NOT NULL,
    dni              VARCHAR(20),
    fecha_nacimiento DATE,
    sexo             VARCHAR(30),
    email            VARCHAR(150),
    telefono         VARCHAR(30),
    direccion        TEXT,
    observaciones    TEXT,
    activo           BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at       TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at       TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    CONSTRAINT fk_pacientes_profesional
        FOREIGN KEY (profesional_id) REFERENCES profesionales (id)
);

-- -----------------------------------------------------------------------------
-- 3. agenda
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS agenda (
    id                BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    profesional_id    BIGINT       NOT NULL,
    paciente_id       BIGINT       NOT NULL,
    fecha_hora_inicio TIMESTAMPTZ  NOT NULL,
    fecha_hora_fin    TIMESTAMPTZ  NOT NULL,
    estado            VARCHAR(20)  NOT NULL,
    motivo            VARCHAR(255),
    observaciones     TEXT,
    created_at        TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at        TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    CONSTRAINT fk_agenda_profesional
        FOREIGN KEY (profesional_id) REFERENCES profesionales (id),
    CONSTRAINT fk_agenda_paciente
        FOREIGN KEY (paciente_id) REFERENCES pacientes (id),
    CONSTRAINT chk_agenda_fechas
        CHECK (fecha_hora_fin > fecha_hora_inicio),
    CONSTRAINT chk_agenda_estado
        CHECK (estado IN ('pendiente', 'confirmado', 'cancelado', 'atendido', 'ausente'))
);

-- -----------------------------------------------------------------------------
-- 4. consultas
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS consultas (
    id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    profesional_id  BIGINT      NOT NULL,
    paciente_id     BIGINT      NOT NULL,
    agenda_id       BIGINT,
    fecha_consulta  TIMESTAMPTZ NOT NULL,
    motivo_consulta TEXT,
    evaluacion      TEXT,
    diagnostico     TEXT,
    indicaciones    TEXT,
    observaciones   TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT fk_consultas_profesional
        FOREIGN KEY (profesional_id) REFERENCES profesionales (id),
    CONSTRAINT fk_consultas_paciente
        FOREIGN KEY (paciente_id) REFERENCES pacientes (id),
    CONSTRAINT fk_consultas_agenda
        FOREIGN KEY (agenda_id) REFERENCES agenda (id),
    CONSTRAINT uq_consultas_agenda UNIQUE (agenda_id)
);

-- -----------------------------------------------------------------------------
-- 5. plantillas_planes
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS plantillas_planes (
    id             BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    profesional_id BIGINT       NOT NULL,
    nombre         VARCHAR(150) NOT NULL,
    descripcion    TEXT,
    objetivo       TEXT,
    metadatos      JSONB        NOT NULL DEFAULT '{}'::JSONB,
    activa         BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    CONSTRAINT fk_plantillas_planes_profesional
        FOREIGN KEY (profesional_id) REFERENCES profesionales (id)
);

-- -----------------------------------------------------------------------------
-- 6. plantilla_detalles
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS plantilla_detalles (
    id           BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    plantilla_id BIGINT      NOT NULL,
    tipo_comida  VARCHAR(50) NOT NULL,
    horario      TIME,
    descripcion  TEXT,
    alimentos    JSONB,
    indicaciones TEXT,
    orden        INTEGER     NOT NULL,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT fk_plantilla_detalles_plantilla
        FOREIGN KEY (plantilla_id) REFERENCES plantillas_planes (id) ON DELETE CASCADE
);

-- -----------------------------------------------------------------------------
-- 7. planes_alimentarios
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS planes_alimentarios (
    id             BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    profesional_id BIGINT       NOT NULL,
    paciente_id    BIGINT       NOT NULL,
    consulta_id    BIGINT,
    plantilla_id   BIGINT,
    nombre         VARCHAR(150) NOT NULL,
    fecha_inicio   DATE,
    fecha_fin      DATE,
    objetivo       TEXT,
    observaciones  TEXT,
    metadatos      JSONB        NOT NULL DEFAULT '{}'::JSONB,
    estado         VARCHAR(20)  NOT NULL,
    created_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    CONSTRAINT fk_planes_profesional
        FOREIGN KEY (profesional_id) REFERENCES profesionales (id),
    CONSTRAINT fk_planes_paciente
        FOREIGN KEY (paciente_id) REFERENCES pacientes (id),
    CONSTRAINT fk_planes_consulta
        FOREIGN KEY (consulta_id) REFERENCES consultas (id),
    CONSTRAINT fk_planes_plantilla
        FOREIGN KEY (plantilla_id) REFERENCES plantillas_planes (id),
    CONSTRAINT chk_planes_estado
        CHECK (estado IN ('borrador', 'activo', 'finalizado', 'archivado'))
);

-- -----------------------------------------------------------------------------
-- 8. plan_detalles
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS plan_detalles (
    id           BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    plan_id      BIGINT      NOT NULL,
    tipo_comida  VARCHAR(50) NOT NULL,
    horario      TIME,
    descripcion  TEXT,
    alimentos    JSONB,
    indicaciones TEXT,
    orden        INTEGER     NOT NULL,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT fk_plan_detalles_plan
        FOREIGN KEY (plan_id) REFERENCES planes_alimentarios (id) ON DELETE CASCADE
);

-- -----------------------------------------------------------------------------
-- 9. antecedentes_paciente
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS antecedentes_paciente (
    id             BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    paciente_id    BIGINT      NOT NULL,
    profesional_id BIGINT      NOT NULL,
    tipo           VARCHAR(50) NOT NULL,
    descripcion    TEXT        NOT NULL,
    fecha_registro DATE        NOT NULL,
    observaciones  TEXT,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT fk_antecedentes_paciente
        FOREIGN KEY (paciente_id) REFERENCES pacientes (id),
    CONSTRAINT fk_antecedentes_profesional
        FOREIGN KEY (profesional_id) REFERENCES profesionales (id),
    CONSTRAINT chk_antecedentes_tipo
        CHECK (tipo IN ('antecedente_medico', 'alergia', 'intolerancia', 'medicacion', 'otro'))
);

-- -----------------------------------------------------------------------------
-- 10. mediciones (sin updated_at según el modelo)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS mediciones (
    id                     BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    paciente_id            BIGINT       NOT NULL,
    profesional_id         BIGINT       NOT NULL,
    consulta_id            BIGINT,
    fecha_medicion         TIMESTAMPTZ  NOT NULL,
    peso                   NUMERIC(6,2),
    altura                 NUMERIC(5,2),
    imc                    NUMERIC(5,2),
    circunferencia_cintura NUMERIC(6,2),
    otras_medidas          JSONB,
    observaciones          TEXT,
    created_at             TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    CONSTRAINT fk_mediciones_paciente
        FOREIGN KEY (paciente_id) REFERENCES pacientes (id),
    CONSTRAINT fk_mediciones_profesional
        FOREIGN KEY (profesional_id) REFERENCES profesionales (id),
    CONSTRAINT fk_mediciones_consulta
        FOREIGN KEY (consulta_id) REFERENCES consultas (id)
);

-- Asegura las columnas nuevas también cuando las tablas ya existían.
ALTER TABLE plantillas_planes
    ADD COLUMN IF NOT EXISTS metadatos JSONB NOT NULL DEFAULT '{}'::JSONB;

ALTER TABLE planes_alimentarios
    ADD COLUMN IF NOT EXISTS metadatos JSONB NOT NULL DEFAULT '{}'::JSONB;

-- =============================================================================
-- Índices
-- =============================================================================
CREATE INDEX IF NOT EXISTS idx_pacientes_profesional_id        ON pacientes (profesional_id);
CREATE INDEX IF NOT EXISTS idx_pacientes_apellido_nombre       ON pacientes (apellido, nombre);
CREATE INDEX IF NOT EXISTS idx_pacientes_dni                   ON pacientes (dni);

CREATE INDEX IF NOT EXISTS idx_agenda_profesional_id           ON agenda (profesional_id);
CREATE INDEX IF NOT EXISTS idx_agenda_paciente_id              ON agenda (paciente_id);
CREATE INDEX IF NOT EXISTS idx_agenda_fecha_hora_inicio        ON agenda (fecha_hora_inicio);
CREATE INDEX IF NOT EXISTS idx_agenda_profesional_inicio       ON agenda (profesional_id, fecha_hora_inicio);

CREATE INDEX IF NOT EXISTS idx_consultas_profesional_id        ON consultas (profesional_id);
CREATE INDEX IF NOT EXISTS idx_consultas_paciente_id           ON consultas (paciente_id);
CREATE INDEX IF NOT EXISTS idx_consultas_fecha_consulta        ON consultas (fecha_consulta);

CREATE INDEX IF NOT EXISTS idx_plantillas_planes_profesional_id ON plantillas_planes (profesional_id);
CREATE INDEX IF NOT EXISTS idx_plantilla_detalles_plantilla_id  ON plantilla_detalles (plantilla_id);

CREATE INDEX IF NOT EXISTS idx_planes_profesional_id           ON planes_alimentarios (profesional_id);
CREATE INDEX IF NOT EXISTS idx_planes_paciente_id              ON planes_alimentarios (paciente_id);
CREATE INDEX IF NOT EXISTS idx_planes_consulta_id              ON planes_alimentarios (consulta_id);
CREATE INDEX IF NOT EXISTS idx_planes_plantilla_id             ON planes_alimentarios (plantilla_id);

CREATE INDEX IF NOT EXISTS idx_plan_detalles_plan_id           ON plan_detalles (plan_id);

CREATE INDEX IF NOT EXISTS idx_antecedentes_paciente_id        ON antecedentes_paciente (paciente_id);
CREATE INDEX IF NOT EXISTS idx_antecedentes_profesional_id     ON antecedentes_paciente (profesional_id);

CREATE INDEX IF NOT EXISTS idx_mediciones_paciente_id          ON mediciones (paciente_id);
CREATE INDEX IF NOT EXISTS idx_mediciones_profesional_id       ON mediciones (profesional_id);
CREATE INDEX IF NOT EXISTS idx_mediciones_consulta_id          ON mediciones (consulta_id);
CREATE INDEX IF NOT EXISTS idx_mediciones_fecha_medicion       ON mediciones (fecha_medicion);

-- =============================================================================
-- Triggers updated_at
-- =============================================================================
DROP TRIGGER IF EXISTS trg_profesionales_updated_at ON profesionales;
CREATE TRIGGER trg_profesionales_updated_at
    BEFORE UPDATE ON profesionales
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_pacientes_updated_at ON pacientes;
CREATE TRIGGER trg_pacientes_updated_at
    BEFORE UPDATE ON pacientes
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_agenda_updated_at ON agenda;
CREATE TRIGGER trg_agenda_updated_at
    BEFORE UPDATE ON agenda
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_consultas_updated_at ON consultas;
CREATE TRIGGER trg_consultas_updated_at
    BEFORE UPDATE ON consultas
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_plantillas_planes_updated_at ON plantillas_planes;
CREATE TRIGGER trg_plantillas_planes_updated_at
    BEFORE UPDATE ON plantillas_planes
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_plantilla_detalles_updated_at ON plantilla_detalles;
CREATE TRIGGER trg_plantilla_detalles_updated_at
    BEFORE UPDATE ON plantilla_detalles
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_planes_alimentarios_updated_at ON planes_alimentarios;
CREATE TRIGGER trg_planes_alimentarios_updated_at
    BEFORE UPDATE ON planes_alimentarios
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_plan_detalles_updated_at ON plan_detalles;
CREATE TRIGGER trg_plan_detalles_updated_at
    BEFORE UPDATE ON plan_detalles
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_antecedentes_paciente_updated_at ON antecedentes_paciente;
CREATE TRIGGER trg_antecedentes_paciente_updated_at
    BEFORE UPDATE ON antecedentes_paciente
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

COMMIT;