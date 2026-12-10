import { API_URL } from './api';
import { HttpClient } from '@angular/common/http';
import { computed, DestroyRef, Injectable, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { tap } from 'rxjs';
import { PeticionLogin, RespuestaLogin } from '../models/login';
import { PeticionRegistro, RespuestaRegistro } from '../models/registro';

import { perfiles, Rol } from '../models/perfil';
export type { Rol } from '../models/perfil';

interface Sesion {
  token: string;
  rol: Rol;
  caducidad: number;
}

/** Mantiene la sesión de la pestaña y la cierra al caducar. */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly url = API_URL + '/auth';
  private readonly clave = 'aparkao.token';
  private readonly router = inject(Router);
  private readonly sesion = signal<Sesion | null>(null);
  readonly sesionActiva = computed(() => this.sesion() !== null);
  readonly rol = computed(() => this.sesion()?.rol);
  readonly accesos = computed(() => {
    const rol = this.rol();
    return rol ? perfiles[rol].accesos() : [];
  });
  private temporizador?: ReturnType<typeof setTimeout>;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.temporizador));
    const token = sessionStorage.getItem(this.clave);
    if (token !== null) {
      try {
        this.activar(token);
      } catch {
        sessionStorage.removeItem(this.clave);
      }
    }
  }

  registrar(datos: PeticionRegistro) {
    return this.http.post<RespuestaRegistro>(this.url + '/registro', datos);
  }

  iniciarSesion(datos: PeticionLogin) {
    return this.http.post<RespuestaLogin>(this.url + '/login', datos).pipe(
      tap(({ token }) => {
        this.activar(token);
        sessionStorage.setItem(this.clave, token);
      }),
    );
  }

  tokenVigente(): string | null {
    const sesion = this.sesion();
    if (sesion && sesion.caducidad <= Date.now()) {
      this.cerrarSesion('caducada');
      return null;
    }
    return sesion?.token ?? null;
  }

  cerrarSesion(motivo: 'cerrada' | 'caducada' | 'invalida' = 'cerrada'): void {
    clearTimeout(this.temporizador);
    sessionStorage.removeItem(this.clave);
    this.sesion.set(null);
    const ruta = this.router.routerState.snapshot.root.firstChild;
    if (ruta?.data['protegida'] || motivo === 'invalida') {
      void this.router.navigate(['/login'], { queryParams: { motivo }, replaceUrl: true });
    }
  }

  private activar(token: string): void {
    const partes = token.split('.');
    if (partes.length !== 3 || partes.some((parte) => !/^[A-Za-z0-9_-]+$/.test(parte))) {
      throw new Error('Token no válido');
    }
    const contenido = JSON.parse(atob(partes[1].replace(/-/g, '+').replace(/_/g, '/')));
    if (!Number.isSafeInteger(contenido.exp) || contenido.exp * 1000 <= Date.now()) {
      throw new Error('Caducidad no válida');
    }
    const rol = contenido.rol;
    if (rol !== 'ABONADO' && rol !== 'OPERADOR' && rol !== 'ADMIN') {
      throw new Error('Rol no válido');
    }
    const caducidad = contenido.exp * 1000;
    clearTimeout(this.temporizador);
    this.sesion.set({ token, rol, caducidad });
    this.temporizador = setTimeout(() => this.cerrarSesion('caducada'), caducidad - Date.now());
  }
}
