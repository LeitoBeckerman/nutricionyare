import { Link } from 'react-router-dom';
import brandMark from '../assets/logo_yare.jpg';

export function AppHeader() {
  return (
    <header className="app-header">
      <Link aria-label="Nutricion-App, inicio" className="brand" to="/">
        <img alt="" className="brand-mark" height="38" src={brandMark} width="38" />
        <span>Nutricion-App</span>
      </Link>
      <span className="header-label">Gestionar consulta</span>
    </header>
  );
}
