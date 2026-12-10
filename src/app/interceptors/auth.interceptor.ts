import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { API_URL } from '../services/api';
import { AuthService } from '../services/auth.service';

export const authInterceptor: HttpInterceptorFn = (peticion, siguiente) => {
  const destino = new URL(peticion.url, document.baseURI);
  const api = new URL(API_URL);
  if (destino.origin !== api.origin || !destino.pathname.startsWith(api.pathname + '/')) {
    return siguiente(peticion);
  }

  // El login y el registro usan las credenciales del formulario.
  const auth = inject(AuthService);
  const router = inject(Router);
  const token = destino.pathname.startsWith(api.pathname + '/auth/') ? null : auth.tokenVigente();
  const solicitud = token
    ? peticion.clone({ setHeaders: { Authorization: 'Bearer ' + token }, redirect: 'error' })
    : peticion;
  return siguiente(solicitud).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse && (!token || auth.tokenVigente() === token)) {
        if (error.status === 401 && token) auth.cerrarSesion('invalida');
        if (error.status === 403) void router.navigateByUrl('/sin-permiso');
      }
      return throwError(() => error);
    }),
  );
};
