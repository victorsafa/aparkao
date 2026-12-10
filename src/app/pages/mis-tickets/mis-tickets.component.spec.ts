import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from '../../app.routes';
import { authInterceptor } from '../../interceptors/auth.interceptor';
import { API_URL } from '../../services/api';
import { AuthService } from '../../services/auth.service';

describe('Mis tickets', () => {
  const clave = 'aparkao.token';
  const url = API_URL + '/tickets';
  const ticket = {
    idTicket: 7,
    matricula: '1234BCD',
    estado: 'ACTIVO',
    horaEntrada: '2026-01-03T10:15:00',
    horaSalida: null,
    minutos: null,
    importe: null,
    plaza: { numero: 12, planta: -1 },
  };
  let http: HttpTestingController;
  let harness: RouterTestingHarness;

  function guardarSesion(rol: string, segundos = 3600) {
    const exp = Math.floor(Date.now() / 1000) + segundos;
    const token = 'cabecera.' + btoa(JSON.stringify({ rol, exp })).replace(/=+$/, '') + '.firma';
    sessionStorage.setItem(clave, token);
    return token;
  }

  function texto() {
    harness.detectChanges();
    return harness.routeNativeElement!.textContent.replace(/\s+/g, ' ');
  }

  function pulsar(nombre: string) {
    harness.detectChanges();
    const botones = harness.routeNativeElement!.querySelectorAll('button');
    Array.from(botones)
      .find((boton) => boton.textContent.trim() === nombre)!
      .click();
  }

  beforeEach(async () => {
    sessionStorage.removeItem(clave);
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpTestingController);
    harness = await RouterTestingHarness.create();
  });

  afterEach(() => {
    http.verify();
    sessionStorage.removeItem(clave);
    vi.useRealTimers();
  });

  it('pide iniciar sesión antes de solicitar tickets', async () => {
    await harness.navigateByUrl('/mis-tickets');
    expect(texto()).toContain('Inicia sesión');
    expect(TestBed.inject(Router).url).toContain('/login');
  });

  it.each(['OPERADOR', 'ADMIN'])('oculta el enlace y deniega la ruta a %s', async (rol) => {
    const token = guardarSesion(rol);
    await harness.navigateByUrl('/');
    http.expectOne(API_URL + '/plazas/disponibilidad').flush([]);
    http.expectOne(API_URL + '/tarifas/vigente').flush(null);
    expect(texto()).not.toContain('Mis tickets');
    await harness.navigateByUrl('/mis-tickets');
    expect(texto()).toContain('No tienes permiso');
    expect(sessionStorage.getItem(clave)).toBe(token);
  });

  it('abre desde el menú, pagina en el servidor y reintenta el listado y el detalle', async () => {
    const token = guardarSesion('ABONADO');
    await harness.navigateByUrl('/');
    http.expectOne(API_URL + '/plazas/disponibilidad').flush([]);
    http.expectOne(API_URL + '/tarifas/vigente').flush(null);
    harness.routeNativeElement!.querySelector<HTMLAnchorElement>('a[href="/mis-tickets"]')!.click();
    await harness.fixture.whenStable();
    expect(texto()).toContain('Cargando tickets');
    const inicial = http.expectOne(url + '?page=0&size=20');
    expect(inicial.request.headers.get('Authorization')).toBe('Bearer ' + token);
    inicial.flush({ content: [ticket], number: 0, totalPages: 2 });
    pulsar('Siguiente');
    http.expectOne(url + '?page=1&size=20').flush(null, { status: 503, statusText: 'Error' });
    expect(texto()).toContain('No se han podido consultar');
    pulsar('Reintentar');
    http.expectOne(url + '?page=1&size=20').flush({ content: [ticket], number: 1, totalPages: 2 });
    expect(texto()).toContain('Página 2 de 2');
    pulsar('Ver ticket 7');
    expect(texto()).toContain('Cargando detalle');
    http.expectOne(url + '/7').flush(null, { status: 503, statusText: 'Error' });
    pulsar('Reintentar');
    http.expectOne(url + '/7').flush(ticket);
    expect(texto()).toContain('Sin salida registrada');
    expect(texto()).toContain('Planta -1');
    pulsar('Volver al listado');
    expect(texto()).toContain('Página 2 de 2');
    pulsar('Cerrar sesión');
    await harness.fixture.whenStable();
    expect(texto()).toContain('Has cerrado la sesión');
    expect(texto()).not.toContain(ticket.matricula);
  });

  it('muestra la página vacía', async () => {
    guardarSesion('ABONADO');
    await harness.navigateByUrl('/mis-tickets');
    http.expectOne(url + '?page=0&size=20').flush({ content: [], number: 0, totalPages: 0 });
    expect(texto()).toContain('Todavía no tienes tickets');
  });

  it.each([401, 403])('gestiona HTTP %i en el detalle', async (status) => {
    const token = guardarSesion('ABONADO');
    await harness.navigateByUrl('/mis-tickets');
    http.expectOne(url + '?page=0&size=20').flush({ content: [ticket], number: 0, totalPages: 1 });
    pulsar('Ver ticket 7');
    http.expectOne(url + '/7').flush(null, { status, statusText: 'Error' });
    await harness.fixture.whenStable();
    expect(texto()).toContain(status === 401 ? 'Tu sesión ya no es válida' : 'No tienes permiso');
    expect(texto()).not.toContain(ticket.matricula);
    expect(sessionStorage.getItem(clave)).toBe(status === 401 ? null : token);
  });

  it('al caducar cancela la petición pendiente y sale de la página', async () => {
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] });
    guardarSesion('ABONADO', 10);
    await harness.navigateByUrl('/mis-tickets');
    const pendiente = http.expectOne(url + '?page=0&size=20');
    await vi.advanceTimersByTimeAsync(10000);
    await harness.fixture.whenStable();
    expect(texto()).toContain('Tu sesión ha caducado');
    expect(pendiente.cancelled).toBe(true);
    expect(sessionStorage.getItem(clave)).toBeNull();
  });

  it('limita el Bearer al origen y ruta de la API', () => {
    const token = guardarSesion('ABONADO');
    const cliente = TestBed.inject(HttpClient);
    for (const destino of [
      'https://otro.example/api/v1/tickets',
      'http://localhost:8081/api/v1/tickets',
      API_URL + '0/tickets',
      API_URL + '/../privado',
      API_URL + '/auth/login',
    ]) {
      cliente.get(destino).subscribe({ error: () => {} });
      const peticion = http.expectOne(destino);
      expect(peticion.request.headers.has('Authorization')).toBe(false);
      peticion.flush(null, { status: 401, statusText: 'Unauthorized' });
    }
    expect(TestBed.inject(AuthService).tokenVigente()).toBe(token);
  });
});
