import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ClinicalRecordsPanel } from './ClinicalRecordsPanel';
import { getPatientAttentions } from './clinicalRecordService';

vi.mock('./clinicalRecordService', () => ({
  getPatientAttentions: vi.fn(),
}));

describe('ClinicalRecordsPanel', () => {
  afterEach(() => {
    window.sessionStorage.removeItem('nutriquenta_session');
    vi.clearAllMocks();
  });

  it('loads read-only attentions and refetches them for the selected date range', async () => {
    window.sessionStorage.setItem('nutriquenta_session', 'test-session');
    vi.mocked(getPatientAttentions).mockResolvedValue([{
      id: 'consultation-1',
      patientId: '42',
      appointmentId: 'appointment-1',
      attendedAt: '2026-02-01T14:00:00.000Z',
      reason: 'Control nutricional',
      clinicalSummary: 'Evolución favorable',
      evolution: 'Continúa el plan',
      indications: 'Mantener pautas',
      observations: 'Sin novedades',
      durationMinutes: 45,
      measurement: {
        id: 'measurement-1',
        measuredAt: '2026-02-01T14:00:00.000Z',
        weightKg: null,
        heightCm: null,
        bmi: null,
        waistCm: null,
        observations: 'No se midió',
      },
    }]);

    render(<ClinicalRecordsPanel patientId="42" />);
    expect(await screen.findByText('Control nutricional')).toBeInTheDocument();
    expect(screen.getByText('No se midió')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /guardar/i })).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Desde'), { target: { value: '2099-01-01' } });
    fireEvent.change(screen.getByLabelText('Hasta'), { target: { value: '2099-01-02' } });

    await waitFor(() => {
      expect(getPatientAttentions).toHaveBeenLastCalledWith(
        '42',
        new Date(2099, 0, 1).toISOString(),
        new Date(2099, 0, 2, 23, 59, 59, 999).toISOString(),
      );
    });
  });
});
