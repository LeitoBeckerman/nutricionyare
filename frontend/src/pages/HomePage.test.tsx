import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { HomePage } from './HomePage';

describe('HomePage', () => {
  it('muestra la bienvenida y la comprobación de la API', () => {
    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { name: 'Bienvenida a Nutricion-App' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Probar conexión con la API' })).toBeInTheDocument();
  });
});
