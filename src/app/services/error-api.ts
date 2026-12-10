import { HttpErrorResponse } from '@angular/common/http';

/** Recoge los errores de campo o el detalle de negocio que devuelve Spring. */
export function mensajeError(error: HttpErrorResponse, alternativa: string): string {
  const campos = Object.values(error.error?.errores ?? {}).filter(
    (valor) => typeof valor === 'string',
  );
  if (campos.length) return campos.join(' ');
  return typeof error.error?.detail === 'string' ? error.error.detail : alternativa;
}
