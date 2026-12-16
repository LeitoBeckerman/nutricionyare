import { Link } from 'react-router-dom';
import brandMark from '../assets/logo_yare.jpg';
import { useAuth } from '../features/auth/useAuth';

export function AppHeader() {
  const { session, logout } = useAuth();
  return (
    <header className="app-header">
      <Link aria-label="NutriQuenta, inicio" className="brand" to="/">
        <img alt="" className="brand-mark" height="38" src={brandMark} width="38" />
        <span>NutriQuenta</span>
      </Link>
      <div className="header-account">
        <span className="header-label">
          {session ? `${session.professional.nombre} ${session.professional.apellido}` : ''}
        </span>
        <button className="logout-button" onClick={logout} type="button">
          Cerrar sesión
        </button>
      </div>
    </header>
  );
}
