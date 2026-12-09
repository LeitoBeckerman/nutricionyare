import { Link } from 'react-router-dom';
import { HealthCheckPanel } from '../features/health/HealthCheckPanel';
import { usePatients } from '../features/patients/usePatients';
import styles from './HomePage.module.css';

const modules = [
  {
    initials: 'P',
    title: 'Pacientes',
    description: 'Perfiles pediátricos y adultos en un mismo lugar.',
    tone: 'sage',
    path: '/pacientes',
  },
  {
    initials: 'C',
    title: 'Consultas',
    description: 'Seguimiento e historial de cada encuentro.',
    tone: 'peach',
    path: '/consultas',
  },
  {
    initials: 'A',
    title: 'Agenda',
    description: 'Turnos flexibles, reprogramación y recordatorios.',
    tone: 'lavender',
    path: '/agenda',
  },
  {
    initials: 'P',
    title: 'Planes alimentarios',
    description: 'Pautas y menús organizados para cada paciente.',
    tone: 'yellow',
    path: '/planes',
  },
  {
    initials: 'R',
    title: 'Recetario',
    description: 'Ideas y preparaciones listas para compartir.',
    tone: 'blue',
    path: '/recetario',
  },
] as const;

const summaryItems = [
  { label: 'Pacientes', detail: 'Perfiles y evolución', initials: 'P', tone: 'sage' },
  { label: 'Consultas', detail: 'Historial clínico', initials: 'C', tone: 'peach' },
  { label: 'Turnos de hoy', detail: 'Agenda del consultorio', initials: 'A', tone: 'lavender' },
  { label: 'Planes activos', detail: 'Acompañamiento nutricional', initials: 'N', tone: 'yellow' },
] as const;

export function HomePage() {
  const { patients } = usePatients();
  const today = new Date();
  const todayLabel = new Intl.DateTimeFormat('es-AR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(today);
  const localDate = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, '0'),
    String(today.getDate()).padStart(2, '0'),
  ].join('-');

  return (
    <div className={styles.dashboard}>
      <section aria-labelledby="welcome-title" className={styles.welcome}>
        <div>
          <p className={styles.eyebrow}>Tu consultorio, en un solo lugar</p>
          <h1 id="welcome-title">Un espacio para cuidar mejor.</h1>
          <p className={styles.description}>
            Organiza pacientes, consultas y planes nutricionales con claridad y calidez.
          </p>
        </div>
        <div aria-label={`Hoy, ${todayLabel}`} className={styles.dateCard}>
          <span className={styles.dateIcon} aria-hidden="true">✳</span>
          <span className={styles.dateLabel}>Hoy</span>
          <time dateTime={localDate}>{todayLabel}</time>
        </div>
      </section>

      <section aria-label="Resumen del consultorio" className={styles.summaryGrid}>
        {summaryItems.map((item) => (
          <article className={styles.summaryCard} key={item.label}>
            <div className={`${styles.moduleIcon} ${styles[item.tone]}`} aria-hidden="true">
              {item.initials}
            </div>
            <div className={styles.summaryCopy}>
              <span className={styles.summaryLabel}>{item.label}</span>
              <strong
                aria-label={item.label === 'Pacientes' ? `${patients.length} pacientes` : 'Aún sin datos'}
                className={styles.summaryValue}
              >
                {item.label === 'Pacientes' ? patients.length : '—'}
              </strong>
              <span className={styles.summaryDetail}>{item.detail}</span>
            </div>
          </article>
        ))}
      </section>

      <div className={styles.contentGrid}>
        <section aria-labelledby="agenda-title" className={styles.panel}>
          <div className={styles.panelHeader}>
            <div>
              <p className={styles.sectionEyebrow}>Tu día</p>
              <h2 id="agenda-title">Agenda de hoy</h2>
            </div>
            <span className={styles.statusBadge}>Agenda</span>
          </div>
          <div className={styles.emptyState}>
            <div aria-hidden="true" className={styles.calendarIllustration}>
              <span className={styles.calendarTop} />
              <span className={styles.calendarDot}>·</span>
            </div>
            <h3>Tu día empieza aquí</h3>
            <p>
              Cuando conectes la agenda, tus turnos y horarios aparecerán en este espacio.
            </p>
          </div>
          <div className={styles.panelNote}>
            <span aria-hidden="true" className={styles.noteDot} />
            <p>Preparado para consultas presenciales y virtuales.</p>
          </div>
        </section>

        <section aria-labelledby="modules-title" className={`${styles.panel} ${styles.modulesPanel}`}>
          <div className={styles.panelHeader}>
            <div>
              <p className={styles.sectionEyebrow}>A tu ritmo</p>
              <h2 id="modules-title">Tu espacio de trabajo</h2>
            </div>
          </div>
          <ul className={styles.moduleList}>
            {modules.map((module) => (
              <li key={module.title}>
                <Link
                  aria-label={`${module.title}: ${module.description}`}
                  className={styles.moduleLink}
                  to={module.path}
                >
                  <span className={`${styles.moduleIcon} ${styles[module.tone]}`} aria-hidden="true">
                    {module.initials}
                  </span>
                  <span className={styles.moduleCopy}>
                    <strong>{module.title}</strong>
                    <span>{module.description}</span>
                  </span>
                  <span aria-hidden="true" className={styles.moduleArrow}>↗</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section aria-labelledby="connection-title" className={styles.connectionPanel}>
        <div className={styles.connectionIntro}>
          <span aria-hidden="true" className={styles.connectionMark}>✳</span>
          <div>
            <p className={styles.sectionEyebrow}>Estado del sistema</p>
            <h2 id="connection-title">Conexión y disponibilidad</h2>
          </div>
        </div>
        <HealthCheckPanel />
      </section>
    </div>
  );
}
