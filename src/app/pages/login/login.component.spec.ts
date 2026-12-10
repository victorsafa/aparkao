import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { routes } from '../../app.routes';
import { AuthService } from '../../services/auth.service';
import { LoginComponent } from './login.component';

const url = 'http://localhost:8080/api/v1/auth/login';
const clave = 'aparkao.token';
const datos = { email: 'prueba@example.invalid', contrasena: ' prueba ' };

function tokenDePrueba(exp: number): string {
  const payload = JSON.stringify({ iss: 'parkingapp', sub: '1', rol: 'ABONADO', exp });
  return 'cabecera.' + btoa(payload).replace(/=+$/, '') + '.firma';
}

describe('Inicio de sesión', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    sessionStorage.removeItem(clave);
    TestBed.configureTestingModule({
      providers: [provideRouter(routes), provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    sessionStorage.removeItem(clave);
    vi.useRealTimers();
  });

  it('valida los campos, conserva la contraseña exacta y permite reintentar tras un 401', async () => {
    const harness = await RouterTestingHarness.create();
    const login = await harness.navigateByUrl('/login', LoginComponent);
    for (const valores of [
      { email: 'incorrecto', contrasena: 'a' },
      { ...datos, contrasena: '   ' },
      { ...datos, contrasena: 'á'.repeat(37) },
    ]) {
      login.formulario.setValue(valores);
      login.acceder();
      http.expectNone(url);
    }
    login.formulario.setValue(datos);
    const boton = harness.routeNativeElement!.querySelector('button')!;
    boton.click();
    login.acceder();
    harness.detectChanges();
    expect(boton.disabled).toBe(true);
    const peticion = http.expectOne({ method: 'POST', url });
    expect(peticion.request.body).toEqual(datos);
    peticion.flush(null, { status: 401, statusText: 'Unauthorized' });
    harness.detectChanges();
    expect(boton.disabled).toBe(false);
    expect(harness.routeNativeElement!.querySelector('[role=alert]')?.textContent).toContain(
      'incorrectos',
    );
    expect(sessionStorage.getItem(clave)).toBeNull();
  });

  it('vuelve a la portada después del acceso y cierra la sesión desde la cabecera', async () => {
    const harness = await RouterTestingHarness.create();
    const login = await harness.navigateByUrl('/login', LoginComponent);
    login.formulario.setValue(datos);
    login.acceder();
    const token = tokenDePrueba(Math.floor(Date.now() / 1000) + 3600);
    http.expectOne(url).flush({ token });
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(TestBed.inject(Router).url).toBe('/');
    http.expectOne('http://localhost:8080/api/v1/plazas/disponibilidad').flush([]);
    http.expectOne('http://localhost:8080/api/v1/tarifas/vigente').flush(null);
    expect(sessionStorage.getItem(clave)).toBe(token);
    const acceso = harness.routeNativeElement!.querySelector('.access')!;
    expect(acceso.textContent).toContain('Sesión iniciada');
    acceso.querySelector('button')!.click();
    harness.detectChanges();
    expect(acceso.querySelector('a')?.getAttribute('href')).toBe('/login');
    expect(sessionStorage.getItem(clave)).toBeNull();
  });

  it('restaura una sesión vigente y la elimina al alcanzar exp', () => {
    vi.useFakeTimers();
    sessionStorage.setItem(clave, tokenDePrueba(Math.floor(Date.now() / 1000) + 3));
    const auth = TestBed.inject(AuthService);
    expect(auth.sesionActiva()).toBe(true);
    vi.advanceTimersByTime(3000);
    expect(auth.sesionActiva()).toBe(false);
    expect(sessionStorage.getItem(clave)).toBeNull();
  });

  it.each(['ilegible', tokenDePrueba(1)])('descarta una sesión dañada o caducada', (token) => {
    sessionStorage.setItem(clave, token);
    expect(TestBed.inject(AuthService).sesionActiva()).toBe(false);
    expect(sessionStorage.getItem(clave)).toBeNull();
  });
});
