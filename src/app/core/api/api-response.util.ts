import { GeneralResponse } from '../models/general-response.model';

export function unwrapGeneralResponse<T>(
  response: GeneralResponse<T>,
  fallbackError = 'Request was unsuccessful.',
): T {
  if (!response.success) {
    const message = response.message?.trim();
    throw new Error(message && message.length > 0 ? message : fallbackError);
  }

  return response.resource;
}
