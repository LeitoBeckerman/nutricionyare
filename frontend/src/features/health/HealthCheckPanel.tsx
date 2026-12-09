import { useHealthCheck } from '../../hooks/useHealthCheck';

export function HealthCheckPanel() {
  const { check, error, isChecking, result } = useHealthCheck();

  return (
    <section aria-labelledby="api-check-title" className="health-panel">
      <div>
        <h2 id="api-check-title">Conexión con la API</h2>
        <p>Comprueba que el frontend puede comunicarse con el backend.</p>
      </div>
      <button disabled={isChecking} onClick={() => void check()} type="button">
        {isChecking ? 'Comprobando…' : 'Probar conexión con la API'}
      </button>
      {result && (
        <p aria-live="polite" className="health-result success" role="status">
          API disponible · {result.service}
        </p>
      )}
      {error && (
        <p aria-live="polite" className="health-result error" role="alert">
          No se pudo conectar con la API: {error}
        </p>
      )}
    </section>
  );
}
