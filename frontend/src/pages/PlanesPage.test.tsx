import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { PlanProvider } from '../features/plans/PlanProvider';
import { usePlans } from '../features/plans/usePlans';
import { PatientProvider } from '../features/patients/PatientProvider';
import { usePatients } from '../features/patients/usePatients';
import { PlanesPage } from './PlanesPage';

function StateProbe() {
  const { patients, addPatient } = usePatients();
  const { plans } = usePlans();
  const adult = patients.find((patient) => patient.id === 'example-adult');
  const otherAdult = patients.find((patient) => patient.name === 'Otro paciente adulto');
  const lastPlan = plans[0];

  return (
    <div>
      <output data-testid="original-adult">
        {adult?.weightKg}|{adult?.heightCm}|{adult?.profileType === 'adult' ? adult.bmi : ''}
      </output>
      <output data-testid="other-adult-id">{otherAdult?.id ?? ''}</output>
      <output data-testid="last-plan">
        {lastPlan?.patientId ?? ''}|{lastPlan?.patient.weightKg ?? ''}|{lastPlan?.patient.heightCm ?? ''}
      </output>
      <button
        onClick={() => addPatient({
          name: 'Otro paciente adulto',
          profileType: 'adult',
          weightKg: 83,
          heightCm: 182,
          bmi: 83 / (1.82 ** 2),
          bodyFatPercent: null,
          labAnalysis: '',
          dietEvolution: '',
          pathologies: '',
          sportsNutrition: '',
          observations: '',
        })}
        type="button"
      >
        Agregar segundo adulto
      </button>
    </div>
  );
}

function renderPlansPage() {
  return render(
    <PatientProvider>
      <PlanProvider>
        <MemoryRouter>
          <PlanesPage />
          <StateProbe />
        </MemoryRouter>
      </PlanProvider>
    </PatientProvider>,
  );
}

describe('PlanesPage', () => {
  it('guarda versiones y mantiene intactos los datos antropométricos de la ficha', () => {
    renderPlansPage();
    fireEvent.change(screen.getByLabelText('Paciente *'), {
      target: { value: 'example-adult' },
    });
    fireEvent.change(screen.getByLabelText('Peso para este plan (kg) *'), {
      target: { value: '70' },
    });
    fireEvent.change(screen.getByLabelText('Talla / altura para este plan (cm) *'), {
      target: { value: '170' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar plan' }));

    expect(screen.getByTestId('original-adult')).toHaveTextContent('68|165|25');
    expect(screen.getByTestId('last-plan')).toHaveTextContent('example-adult|70|170');

    const history = screen.getByRole('region', { name: 'Historial de planes' });
    expect(within(history).getByText('Versión más reciente')).toBeInTheDocument();
    fireEvent.click(within(history).getByRole('button', { name: 'Reabrir' }));
    fireEvent.change(screen.getByLabelText('Título del documento *'), {
      target: { value: 'Plan actualizado' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar nueva versión' }));

    expect(within(history).getByText('Plan actualizado')).toBeInTheDocument();
    expect(within(history).getByText(/Versión 2/)).toBeInTheDocument();
    expect(within(history).getAllByText('Versión más reciente')).toHaveLength(1);
  });

  it('aplica plantillas sin transferir notas clínicas entre pacientes', () => {
    renderPlansPage();
    fireEvent.click(screen.getByRole('button', { name: 'Agregar segundo adulto' }));
    fireEvent.change(screen.getByLabelText('Paciente *'), {
      target: { value: 'example-adult' },
    });
    fireEvent.change(
      screen.getByLabelText('Consideraciones clínicas y recordatorios profesionales'),
      { target: { value: 'Nota clínica que no debe copiarse' } },
    );
    fireEvent.click(screen.getByRole('button', { name: 'Guardar como plantilla' }));
    fireEvent.change(screen.getByLabelText('Nombre de la plantilla *'), {
      target: { value: 'Estructura reusable' },
    });
    fireEvent.change(screen.getByLabelText('Descripción *'), {
      target: { value: 'Estructura sin datos personales' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar plantilla' }));

    fireEvent.change(screen.getByLabelText('Paciente *'), {
      target: { value: screen.getByTestId('other-adult-id').textContent ?? '' },
    });
    const templateName = screen.getByText('Estructura reusable');
    const templateCard = templateName.closest('article');
    if (!templateCard) throw new Error('No se encontró la tarjeta de plantilla.');
    fireEvent.click(within(templateCard).getByRole('button', { name: 'Aplicar a paciente' }));

    expect(screen.getByLabelText('Peso para este plan (kg) *')).toHaveValue(83);
    expect(
      screen.getByLabelText('Consideraciones clínicas y recordatorios profesionales'),
    ).toHaveValue('');
    expect(screen.getByTestId('original-adult')).toHaveTextContent('68|165|25');
  });

  it('previsualiza e imprime el documento A4', () => {
    const printSpy = vi.spyOn(window, 'print').mockImplementation(() => undefined);
    renderPlansPage();
    fireEvent.change(screen.getByLabelText('Paciente *'), {
      target: { value: 'example-pediatric' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Vista previa A4' }));

    expect(screen.getByRole('article', { name: 'Documento del plan alimentario' })).toBeInTheDocument();
    expect(
      within(screen.getByRole('article', { name: 'Documento del plan alimentario' }))
        .getByText('Prevención de atragantamiento:', { exact: false }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Imprimir / Guardar como PDF' }));
    expect(printSpy).toHaveBeenCalledOnce();
    printSpy.mockRestore();
  });
});
