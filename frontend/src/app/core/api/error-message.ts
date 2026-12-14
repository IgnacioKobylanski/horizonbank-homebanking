import { HttpErrorResponse } from '@angular/common/http';

export function describeError(
  err: HttpErrorResponse,
  messages: Record<string, string>,
  fallback: string,
): string {
  if (err.status === 0 || err.status >= 500) {
    return 'No pudimos completar la operación. Intentá de nuevo en un momento.';
  }
  const body = err.error;
  if (body?.errors && typeof body.errors === 'object') {
    return Object.values(body.errors).join('. ');
  }
  if (typeof body?.detail === 'string') {
    return messages[body.detail] ?? body.detail;
  }
  return fallback;
}