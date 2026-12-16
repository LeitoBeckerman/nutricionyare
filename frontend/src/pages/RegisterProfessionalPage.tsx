import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../features/auth/useAuth';
import type { ProfessionalRegistration } from '../features/auth/authService';
import { getErrorMessage } from '../utils/getErrorMessage';
import styles from './AuthPage.module.css';

export function RegisterProfessionalPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState<ProfessionalRegistration>({
    nombre: '',
    apellido: '',
    email: '',
    password: '',
    matricula_profesional: '',
  });
  const [feedback, setFeedback] = useState('');
  const [isError, setIsError] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function updateField(field: keyof ProfessionalRegistration, value: string) {
    setForm((currentForm) => ({ ...currentForm, [field]: value }));
    setFeedback('');
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setFeedback('');
    try {
      const message = await register(form);
      navigate('/login', { replace: true, state: { message } });
    } catch (error) {
      setIsError(true);
      setFeedback(`No se pudo completar el registro: ${getErrorMessage(error)}`);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className={styles.authPage}>
      <section aria-labelledby="register-title" className={styles.authCard}>
        <p className={styles.eyebrow}>NutriQuenta · Nuevo espacio profesional</p>
        <h1 id="register-title">Crear cuenta</h1>
        <p className={styles.description}>
          Registrá tus datos para empezar a organizar tu consultorio.
        </p>
        <form className={styles.form} onSubmit={handleSubmit}>
          <div className={styles.field}>
            <label htmlFor="professional-name">Nombre</label>
            <input
              autoComplete="given-name"
              id="professional-name"
              maxLength={100}
              onChange={(event) => updateField('nombre', event.target.value)}
              required
              value={form.nombre}
            />
          </div>
          <div className={styles.field}>
            <label htmlFor="professional-surname">Apellido</label>
            <input
              autoComplete="family-name"
              id="professional-surname"
              maxLength={100}
              onChange={(event) => updateField('apellido', event.target.value)}
              required
              value={form.apellido}
            />
          </div>
          <div className={styles.field}>
            <label htmlFor="professional-email">Email</label>
            <input
              autoComplete="email"
              id="professional-email"
              maxLength={150}
              onChange={(event) => updateField('email', event.target.value)}
              required
              type="email"
              value={form.email}
            />
          </div>
          <div className={styles.field}>
            <label htmlFor="professional-license">Matrícula profesional (opcional)</label>
            <input
              autoComplete="off"
              id="professional-license"
              maxLength={50}
              onChange={(event) => updateField('matricula_profesional', event.target.value)}
              value={form.matricula_profesional}
            />
          </div>
          <div className={styles.field}>
            <label htmlFor="professional-password">Contraseña</label>
            <input
              autoComplete="new-password"
              id="professional-password"
              maxLength={72}
              minLength={12}
              onChange={(event) => updateField('password', event.target.value)}
              required
              type="password"
              value={form.password}
            />
          </div>
          {feedback && (
            <p
              className={`${styles.feedback} ${isError ? styles.feedbackError : ''}`}
              role={isError ? 'alert' : 'status'}
            >
              {feedback}
            </p>
          )}
          <button className={styles.submitButton} disabled={isSubmitting} type="submit">
            {isSubmitting ? 'Registrando...' : 'Dar de alta profesional'}
          </button>
        </form>
        <Link className={styles.authLink} to="/login">
          ¿Ya tenés cuenta? Iniciar sesión
        </Link>
      </section>
    </main>
  );
}
