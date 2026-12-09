import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { ConsultationProvider } from './features/consultations/ConsultationProvider';
import { PlanProvider } from './features/plans/PlanProvider';
import { PatientProvider } from './features/patients/PatientProvider';
import { AppLayout } from './layouts/AppLayout';
import { AgendaPage } from './pages/AgendaPage';
import { ConsultasPage } from './pages/ConsultasPage';
import { HomePage } from './pages/HomePage';
import { NotFoundPage } from './pages/NotFoundPage';
import { PacientesPage } from './pages/PacientesPage';
import { PlanesPage } from './pages/PlanesPage';
import { RecetarioPage } from './pages/RecetarioPage';

export function App() {
  return (
    <PatientProvider>
      <ConsultationProvider>
        <PlanProvider>
          <BrowserRouter>
            <Routes>
              <Route element={<AppLayout />}>
                <Route index element={<HomePage />} />
                <Route path="pacientes" element={<PacientesPage />} />
                <Route path="consultas" element={<ConsultasPage />} />
                <Route path="agenda" element={<AgendaPage />} />
                <Route path="planes" element={<PlanesPage />} />
                <Route path="recetario" element={<RecetarioPage />} />
                <Route path="*" element={<NotFoundPage />} />
              </Route>
            </Routes>
          </BrowserRouter>
        </PlanProvider>
      </ConsultationProvider>
    </PatientProvider>
  );
}
