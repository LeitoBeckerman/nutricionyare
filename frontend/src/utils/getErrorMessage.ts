import axios from 'axios';

export function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    if (error.response) {
      const responseData: unknown = error.response.data;
      const outerMessage = (
        typeof responseData === 'object'
        && responseData !== null
        && 'message' in responseData
      )
        ? responseData.message
        : undefined;
      const responseMessage = (
        typeof outerMessage === 'object'
        && outerMessage !== null
        && 'message' in outerMessage
      )
        ? outerMessage.message
        : outerMessage;
      if (typeof responseMessage === 'string') {
        return responseMessage;
      }
      if (
        Array.isArray(responseMessage)
        && responseMessage.every((message: unknown) => typeof message === 'string')
      ) {
        return responseMessage.join(' ');
      }
      return `el servidor respondió con estado ${error.response.status}`;
    }

    if (error.request) {
      return 'el servidor no respondió. Verificá que el backend esté iniciado.';
    }
  }

  return error instanceof Error ? error.message : 'ocurrió un error inesperado';
}
