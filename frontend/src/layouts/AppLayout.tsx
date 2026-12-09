import { Outlet } from 'react-router-dom';
import { AppHeader } from '../components/AppHeader';

export function AppLayout() {
  return (
    <div className="app-shell">
      <AppHeader />
      <main className="main-content">
        <Outlet />
      </main>
      <footer className="app-footer">Nutricion-App · Plataforma para profesionales</footer>
    </div>
  );
}
