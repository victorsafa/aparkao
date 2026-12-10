import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Rol } from '../models/perfil';
import { AuthService } from '../services/auth.service';

export const requiereSesion: CanActivateFn = () =>
  !!inject(AuthService).tokenVigente() ||
  inject(Router).createUrlTree(['/login'], { queryParams: { motivo: 'necesaria' } });

/** Permite la navegación si el rol de la sesión figura entre los de la ruta. */
export function requiereRol(...permitidos: Rol[]): CanActivateFn {
  return () => {
    const rol = inject(AuthService).rol();
    return (
      (rol !== undefined && permitidos.includes(rol)) || inject(Router).parseUrl('/sin-permiso')
    );
  };
}
