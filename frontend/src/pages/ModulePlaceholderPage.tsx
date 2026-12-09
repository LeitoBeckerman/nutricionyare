import { Link } from 'react-router-dom';
import styles from './ModulePlaceholderPage.module.css';

interface ModulePlaceholderPageProps {
  title: string;
  description: string;
  nextStep: string;
}

export function ModulePlaceholderPage({
  title,
  description,
  nextStep,
}: ModulePlaceholderPageProps) {
  return (
    <div className={styles.page}>
      <p className={styles.eyebrow}>Módulo del consultorio</p>
      <h1>{title}</h1>
      <p className={styles.description}>{description}</p>
      <section aria-label={`Próximo paso: ${title}`} className={styles.card}>
        <span aria-hidden="true" className={styles.mark}>✳</span>
        <div>
          <h2>Espacio preparado</h2>
          <p>{nextStep}</p>
        </div>
      </section>
      <nav aria-label="Navegación del módulo" className={styles.actions}>
        <Link className={styles.primaryLink} to="/pacientes">Ir a pacientes</Link>
        <Link className={styles.secondaryLink} to="/">Volver al inicio</Link>
      </nav>
    </div>
  );
}
