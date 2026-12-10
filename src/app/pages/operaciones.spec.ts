import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from '../app.routes';
import { authInterceptor } from '../interceptors/auth.interceptor';
import { Plaza } from '../models/plaza';
import { API_URL } from '../services/api';
import { EntradaComponent } from './entrada/entrada.component';
import { MapaPlazasComponent } from './mapa-plazas/mapa-plazas.component';

describe('Entrada de vehículos y mapa de plazas', () => {
  const entradaUrl = API_URL + '/tickets/entrada';
  const plazasUrl = API_URL + '/plazas';
  const libre: Plaza = { idPlaza: 34, numero: 8, planta: -2, tipo: 'ELECTRICA', estado: 'LIBRE' };
  const bloqueada: Plaza = { ...libre, estado: 'BLOQUEADA' };
  const ocupada: Plaza = { ...libre, idPlaza: 35, numero: 9, estado: 'OCUPADA' };
  let http: HttpTestingController;
  let harness: RouterTestingHarness;

  function sesion(rol: string, segundos = 3600) {
    const exp = Math.floor(Date.now() / 1000) + segundos;
    const token = 'cabecera.' + btoa(JSON.stringify({ rol, exp })).replace(/=+$/, '') + '.firma';
    sessionStorage.setItem('aparkao.token', token);
    return token;
  }

  function vista() {
    harness.detectChanges();
    return harness.routeNativeElement!;
  }

  function boton(texto: string) {
    return Array.from(vista().querySelectorAll('button')).find(
      (b) => b.textContent.trim() === texto,
    )!;
  }

  function pagina(page = 0, filtros = '') {
    return http.expectOne({
      method: 'GET',
      url: plazasUrl + '?page=' + page + '&size=20' + filtros,
    });
  }

  beforeEach(async () => {
    sessionStorage.removeItem('aparkao.token');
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
    sessionStorage.removeItem('aparkao.token');
    vi.useRealTimers();
  });

  it.each(['OPERADOR', 'ADMIN'])(
    'muestra ambos enlaces y admite a %s en ambas rutas',
    async (rol) => {
      sesion(rol);
      await harness.navigateByUrl('/');
      http.expectOne(API_URL + '/plazas/disponibilidad').flush([]);
      http.expectOne(API_URL + '/tarifas/vigente').flush(null);
      expect(vista().querySelector('a[href="/entrada"]')).toBeTruthy();
      expect(vista().querySelector('a[href="/mapa-plazas"]')).toBeTruthy();
      await harness.navigateByUrl('/entrada', EntradaComponent);
      await harness.navigateByUrl('/mapa-plazas', MapaPlazasComponent);
      pagina().flush({ content: [], number: 0, totalPages: 0 });
      expect(vista().textContent).toContain('No hay plazas');
    },
  );

  it.each(['ABONADO', 'sin sesión'])(
    'protege las dos rutas y oculta sus enlaces para %s',
    async (rol) => {
      if (rol === 'ABONADO') sesion(rol);
      await harness.navigateByUrl('/');
      http.expectOne(API_URL + '/plazas/disponibilidad').flush([]);
      http.expectOne(API_URL + '/tarifas/vigente').flush(null);
      expect(vista().querySelector('a[href="/entrada"], a[href="/mapa-plazas"]')).toBeNull();
      for (const ruta of ['/entrada', '/mapa-plazas']) {
        await harness.navigateByUrl(ruta);
        expect(vista().textContent).toContain(
          rol === 'ABONADO' ? 'No tienes permiso' : 'Inicia sesión',
        );
      }
    },
  );

  it('valida el formato, evita el doble envío y muestra la asignación del servidor', async () => {
    const token = sesion('OPERADOR');
    const entrada = await harness.navigateByUrl('/entrada', EntradaComponent);
    for (const matricula of ['', '1234BQA', ' 1234BCD', '1234-BCD']) {
      entrada.formulario.setValue({ matricula, tipo: 'NORMAL' });
      entrada.registrar();
      expect(vista().textContent).toContain('Matrícula no válida');
      http.expectNone(entradaUrl);
    }
    entrada.formulario.setValue({ matricula: '1234bcd', tipo: 'ELECTRICA' });
    boton('Registrar entrada').click();
    entrada.registrar();
    expect(boton('Registrando…').matches(':disabled')).toBe(true);
    const post = http.expectOne({ method: 'POST', url: entradaUrl });
    expect(post.request.body).toEqual({ matricula: '1234bcd', tipo: 'ELECTRICA' });
    expect(post.request.headers.get('Authorization')).toBe('Bearer ' + token);
    post.flush(
      { idTicket: 70, matricula: '1234BCD', horaEntrada: '2026-01-03T10:15:00', plaza: ocupada },
      { status: 201, statusText: 'Created' },
    );
    expect(vista().textContent).toContain('Ticket 70');
    expect(vista().textContent).toContain('Plaza 9 · Planta -2');
    expect(vista().textContent).toContain('1234BCD');
    expect(entrada.formulario.controls.matricula.value).toBe('');
  });

  it('muestra el conflicto de matrícula y la falta de plazas al reintentar', async () => {
    sesion('ADMIN');
    const entrada = await harness.navigateByUrl('/entrada', EntradaComponent);
    entrada.formulario.setValue({ matricula: '1234BCD', tipo: 'ELECTRICA' });
    entrada.registrar();
    const conflicto = 'La matrícula ya tiene un ticket activo';
    http
      .expectOne(entradaUrl)
      .flush({ detail: conflicto }, { status: 409, statusText: 'Conflict' });
    expect(vista().textContent).toContain(conflicto);
    boton('Reintentar').click();
    const falta = 'No hay plazas disponibles del tipo solicitado';
    http
      .expectOne(entradaUrl)
      .flush({ detail: falta }, { status: 422, statusText: 'Unprocessable Content' });
    expect(vista().textContent).toContain(falta);
  });

  it('cancela consultas obsoletas, pagina y reintenta con los mismos filtros', async () => {
    sesion('OPERADOR');
    const mapa = await harness.navigateByUrl('/mapa-plazas', MapaPlazasComponent);
    const antigua = pagina();
    expect(vista().textContent).toContain('Cargando plazas');
    mapa.filtros.setValue({ planta: -2, tipo: 'ELECTRICA', estado: 'LIBRE' });
    expect(antigua.cancelled).toBe(true);
    const filtros = '&planta=-2&tipo=ELECTRICA&estado=LIBRE';
    pagina(0, filtros).flush({ content: [libre], number: 0, totalPages: 2 });
    boton('Siguiente').click();
    pagina(1, filtros).flush(null, { status: 503, statusText: 'Unavailable' });
    boton('Reintentar').click();
    pagina(1, filtros).flush({ content: [libre], number: 1, totalPages: 2 });
    expect(vista().textContent).toContain('página 2 de 2');
    expect(boton('Siguiente').disabled).toBe(true);
    mapa.filtros.controls.estado.setValue(null);
    pagina(0, '&planta=-2&tipo=ELECTRICA').flush({ content: [], number: 0, totalPages: 0 });
    expect(vista().textContent).toContain('No hay plazas');
  });

  it('bloquea y desbloquea con PATCH, recarga la página y evita actuar sobre ocupadas', async () => {
    sesion('ADMIN');
    const mapa = await harness.navigateByUrl('/mapa-plazas', MapaPlazasComponent);
    pagina().flush({ content: [libre, ocupada], number: 0, totalPages: 1 });
    expect(vista().querySelectorAll('article')[1].querySelector('button')).toBeNull();
    mapa.cambiarEstado(ocupada);
    boton('Bloquear').click();
    mapa.cambiarEstado(libre);
    expect(boton('Actualizando…').disabled).toBe(true);
    const url = plazasUrl + '/34/estado';
    const bloquear = http.expectOne({ method: 'PATCH', url });
    expect(bloquear.request.body).toEqual({ estado: 'BLOQUEADA' });
    bloquear.flush(bloqueada);
    pagina().flush({ content: [bloqueada, ocupada], number: 0, totalPages: 1 });
    expect(vista().querySelector('[role=status]')?.textContent).toContain('bloqueada');
    boton('Desbloquear').click();
    const desbloquear = http.expectOne({ method: 'PATCH', url });
    expect(desbloquear.request.body).toEqual({ estado: 'LIBRE' });
    desbloquear.flush(libre);
    pagina().flush({ content: [libre, ocupada], number: 0, totalPages: 1 });
    expect(vista().querySelector('[role=status]')?.textContent).toContain('libre');
  });

  it('recupera la última página disponible si una plaza sale del filtro', async () => {
    sesion('OPERADOR');
    const mapa = await harness.navigateByUrl('/mapa-plazas', MapaPlazasComponent);
    pagina().flush({ content: [], number: 0, totalPages: 0 });
    mapa.filtros.controls.estado.setValue('LIBRE');
    const filtro = '&estado=LIBRE';
    pagina(0, filtro).flush({ content: [libre], number: 0, totalPages: 2 });
    boton('Siguiente').click();
    pagina(1, filtro).flush({ content: [libre], number: 1, totalPages: 2 });
    boton('Bloquear').click();
    http.expectOne(plazasUrl + '/34/estado').flush(bloqueada);
    pagina(1, filtro).flush({ content: [], number: 1, totalPages: 1 });
    pagina(0, filtro).flush({
      content: [{ ...libre, idPlaza: 38, numero: 12 }],
      number: 0,
      totalPages: 1,
    });
    expect(vista().textContent).toContain('página 1 de 1');
    expect(vista().querySelector('article h2')?.textContent).toContain('Plaza 12');
  });

  it('muestra el conflicto y consulta de nuevo el estado antes de permitir otro cambio', async () => {
    sesion('OPERADOR');
    await harness.navigateByUrl('/mapa-plazas');
    pagina().flush({ content: [libre], number: 0, totalPages: 1 });
    boton('Bloquear').click();
    const detail = 'Una plaza ocupada no puede bloquearse';
    http
      .expectOne(plazasUrl + '/34/estado')
      .flush({ detail }, { status: 409, statusText: 'Conflict' });
    pagina().flush({ content: [{ ...libre, estado: 'OCUPADA' }], number: 0, totalPages: 1 });
    expect(vista().textContent).toContain(detail);
    expect(vista().querySelector('article button')).toBeNull();
  });

  it('sale de entrada y cancela el POST al cerrar sesión', async () => {
    sesion('OPERADOR');
    const entrada = await harness.navigateByUrl('/entrada', EntradaComponent);
    entrada.formulario.controls.matricula.setValue('1234BCD');
    entrada.registrar();
    const post = http.expectOne(entradaUrl);
    boton('Cerrar sesión').click();
    await harness.fixture.whenStable();
    expect(post.cancelled).toBe(true);
    expect(vista().textContent).toContain('Has cerrado la sesión');
    expect(vista().querySelector('input[formControlName=matricula]')).toBeNull();
  });

  it('al caducar la sesión cancela el PATCH y retira el mapa', async () => {
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] });
    sesion('ADMIN', 10);
    await harness.navigateByUrl('/mapa-plazas');
    pagina().flush({ content: [libre], number: 0, totalPages: 1 });
    boton('Bloquear').click();
    const patch = http.expectOne(plazasUrl + '/34/estado');
    await vi.advanceTimersByTimeAsync(10000);
    await harness.fixture.whenStable();
    expect(patch.cancelled).toBe(true);
    expect(vista().textContent).toContain('Tu sesión ha caducado');
    expect(vista().querySelector('article')).toBeNull();
  });
});
