import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../features/auth/useAuth';
import { getErrorMessage } from '../utils/getErrorMessage';
import styles from './AuthPage.module.css';

export function LoginPage() {
  const { login } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const registeredMessage = (location.state as { message?: string } | null)?.message;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setErrorMessage('');
    try {
      await login({ email, password });
      navigate('/', { replace: true });
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className={styles.authPage}>
      <section aria-labelledby="login-title" className={styles.authCard}>
        <p className={styles.eyebrow}>NutriQuenta · Acceso profesional</p>
        <h1 id="login-title">Qué bueno verte</h1>
        <p className={styles.description}>
          Iniciá sesión para continuar con la gestión de tu consultorio.
        </p>
        {registeredMessage && <p className={styles.feedback} role="status">{registeredMessage}</p>}
        <form className={styles.form} onSubmit={handleSubmit}>
          <div className={styles.field}>
            <label htmlFor="login-email">Email</label>
            <input
              autoComplete="email"
              id="login-email"
              onChange={(event) => setEmail(event.target.value)}
              required
              type="email"
              value={email}
            />
          </div>
          <div className={styles.field}>
            <label htmlFor="login-password">Contraseña</label>
            <input
              autoComplete="current-password"
              id="login-password"
              onChange={(event) => setPassword(event.target.value)}
              required
              type="password"
              value={password}
            />
          </div>
          {errorMessage && (
            <p className={`${styles.feedback} ${styles.feedbackError}`} role="alert">
              No se pudo iniciar sesión: {errorMessage}
            </p>
          )}
          <button className={styles.submitButton} disabled={isSubmitting} type="submit">
            {isSubmitting ? 'Ingresando...' : 'Iniciar sesión'}
          </button>
        </form>
        <Link className={styles.authLink} to="/registro">
          ¿Primera vez? Dar de alta profesional
        </Link>
      </section>
    </main>
  );
}
