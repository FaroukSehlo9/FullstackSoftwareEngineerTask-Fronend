import { HttpErrorResponse } from '@angular/common/http';

const handledHttpErrors = new WeakSet<object>();

export function markHttpErrorHandled(error: unknown): void {
  if (typeof error === 'object' && error !== null) {
    handledHttpErrors.add(error);
  }
}

export function isHttpErrorHandled(error: unknown): boolean {
  return typeof error === 'object' && error !== null && handledHttpErrors.has(error);
}

export function extractApiError(error: unknown, fallback = 'An unexpected error occurred.'): string {
  if (error instanceof HttpErrorResponse) {
    if (error.status === 0) {
      return 'Unable to reach the server. Please check your connection and try again.';
    }

    const payload = error.error;

    if (typeof payload === 'string' && payload.trim().length > 0) {
      return payload.trim();
    }

    if (payload && typeof payload === 'object') {
      const record = payload as Record<string, unknown>;
      const message = readNonEmptyString(record['message'])
        ?? readNonEmptyString(record['detail'])
        ?? readNonEmptyString(record['title']);

      if (message) {
        return message;
      }

      const validationErrors = extractValidationErrors(record['errors']);
      if (validationErrors) {
        return validationErrors;
      }
    }

    if (error.statusText && error.statusText !== 'OK') {
      return `Request failed (${error.status} ${error.statusText}).`;
    }

    return error.message || fallback;
  }

  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message.trim();
  }

  if (typeof error === 'string' && error.trim().length > 0) {
    return error.trim();
  }

  return fallback;
}

function readNonEmptyString(value: unknown): string | null {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

function extractValidationErrors(errors: unknown): string | null {
  if (Array.isArray(errors)) {
    const messages = errors
      .map((item) => readNonEmptyString(item))
      .filter((item): item is string => item !== null);
    return messages.length > 0 ? messages.join(' ') : null;
  }

  if (errors && typeof errors === 'object') {
    const messages = Object.values(errors as Record<string, unknown>)
      .flatMap((entry) => (Array.isArray(entry) ? entry : [entry]))
      .map((item) => readNonEmptyString(item))
      .filter((item): item is string => item !== null);
    return messages.length > 0 ? messages.join(' ') : null;
  }

  return null;
}
