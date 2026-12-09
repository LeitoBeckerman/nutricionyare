import { describe, expect, it } from 'vitest';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';

describe('AppController', () => {
  it('returns an API health status without a database connection', () => {
    const controller = new AppController(new AppService());
    const response = controller.getHealth();

    expect(response).toMatchObject({
      status: 'ok',
      service: 'nutricion-app-api',
    });
    expect(Number.isNaN(Date.parse(response.timestamp))).toBe(false);
  });
});
