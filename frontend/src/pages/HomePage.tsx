import { HealthCheckPanel } from '../features/health/HealthCheckPanel';
import styles from './HomePage.module.css';

export function HomePage() {
  return (
    <section className={styles.welcome} aria-labelledby="welcome-title">
      <p className={styles.eyebrow}>Tu espacio de trabajo</p>
      <h1 id="welcome-title">Bienvenida a Nutricion-App</h1>
      <p className={styles.description}>
        La base de tu consultorio digital está lista. Desde aquí construiremos herramientas claras
        para acompañar tu práctica profesional.
      </p>
      <HealthCheckPanel />
    </section>
  );
}
