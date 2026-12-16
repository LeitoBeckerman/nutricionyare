import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom';
import type { ReactNode } from 'react';
import { ConsultationProvider } from './features/consultations/ConsultationProvider';
import { PlanProvider } from './features/plans/PlanProvider';
import { PatientProvider } from './features/patients/PatientProvider';
import { AuthProvider } from './features/auth/AuthProvider';
import { useAuth } from './features/auth/useAuth';
import { AppLayout } from './layouts/AppLayout';
import { AgendaPage } from './pages/AgendaPage';
import { LoginPage } from './pages/LoginPage';
import { ConsultasPage } from './pages/ConsultasPage';
import { HomePage } from './pages/HomePage';
import { NotFoundPage } from './pages/NotFoundPage';
import { PacientesPage } from './pages/PacientesPage';
import { PlanesPage } from './pages/PlanesPage';
import { RegisterProfessionalPage } from './pages/RegisterProfessionalPage';
import { RecetarioPage } from './pages/RecetarioPage';

function RequireAuthentication() {
  const { isAuthenticated } = useAuth();
  if (!isAuthenticated) {
    return <Navigate replace to="/login" />;
  }
  return (
    <PatientProvider>
      <ConsultationProvider>
        <PlanProvider>
          <Outlet />
        </PlanProvider>
      </ConsultationProvider>
    </PatientProvider>
  );
}

function PublicOnlyRoute({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? <Navigate replace to="/" /> : children;
}

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route
            path="/login"
            element={<PublicOnlyRoute><LoginPage /></PublicOnlyRoute>}
          />
          <Route
            path="/registro"
            element={<PublicOnlyRoute><RegisterProfessionalPage /></PublicOnlyRoute>}
          />
          <Route element={<RequireAuthentication />}>
            <Route element={<AppLayout />}>
              <Route index element={<HomePage />} />
              <Route path="pacientes" element={<PacientesPage />} />
              <Route path="consultas" element={<ConsultasPage />} />
              <Route path="agenda" element={<AgendaPage />} />
              <Route path="planes" element={<PlanesPage />} />
              <Route path="recetario" element={<RecetarioPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
