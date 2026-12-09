import axios from 'axios';

export function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    if (error.response) {
      return `el servidor respondió con estado ${error.response.status}`;
    }

    if (error.request) {
      return 'el servidor no respondió. Verificá que el backend esté iniciado.';
    }
  }

  return error instanceof Error ? error.message : 'ocurrió un error inesperado';
}
