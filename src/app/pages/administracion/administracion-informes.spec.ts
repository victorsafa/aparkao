import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from '../../app.routes';
import { authInterceptor } from '../../interceptors/auth.interceptor';
import { API_URL } from '../../services/api';

describe('Administración e informes', () => {
  let http: HttpTestingController;
  let harness: RouterTestingHarness;
  const tarifa = {
    idTarifa: 7,
    precioPorMinuto: 0.0123,
    minCortesia: 0,
    topeMaximo: 8.9,
    fechaAplica: '2026-04-01',
  };

  beforeEach(async () => {
    sessionStorage.clear();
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
    sessionStorage.clear();
    vi.useRealTimers();
  });

  function sesion(rol = 'ADMIN', segundos = 3600) {
    const exp = Math.floor(Date.now() / 1000) + segundos;
    sessionStorage.setItem(
      'aparkao.token',
      'a.' + btoa(JSON.stringify({ rol, exp })).replace(/=+$/, '') + '.b',
    );
  }

  function vista() {
    harness.detectChanges();
    return harness.routeNativeElement!;
  }

  function peticion(method: string, ruta: string) {
    return http.expectOne({ method, url: API_URL + ruta });
  }

  function campo(form: HTMLFormElement, nombre: string, valor: string) {
    const control = form.querySelector<HTMLInputElement>('[name="' + nombre + '"]')!;
    control.value = valor;
    control.dispatchEvent(new Event('input'));
  }

  function rellenar(form: HTMLFormElement, datos: Record<string, string>) {
    for (const [k, v] of Object.entries(datos)) campo(form, k, v);
  }

  async function administracion() {
    sesion();
    await harness.navigateByUrl('/administracion');
    peticion('GET', '/tarifas/vigente').flush(tarifa);
    return vista().querySelectorAll('form');
  }

  it.each(['ADMIN', 'OPERADOR', 'ABONADO', 'sin sesión'])(
    'comprueba menú y acceso directo para %s',
    async (rol) => {
      if (rol !== 'sin sesión') sesion(rol);
      await harness.navigateByUrl('/');
      peticion('GET', '/plazas/disponibilidad').flush([]);
      peticion('GET', '/tarifas/vigente').flush(tarifa);
      for (const ruta of ['/administracion', '/informes']) {
        expect(!!vista().querySelector(`a[href="${ruta}"]`)).toBe(rol === 'ADMIN');
      }
      for (const ruta of ['/administracion', '/informes']) {
        await harness.navigateByUrl(ruta);
        if (rol === 'ADMIN') {
          expect(TestBed.inject(Router).url).toBe(ruta);
          if (ruta === '/administracion') peticion('GET', '/tarifas/vigente').flush(tarifa);
          else peticion('GET', '/informes/ocupacion').flush([]);
        } else {
          expect(TestBed.inject(Router).url).toContain(
            rol === 'sin sesión' ? '/login' : '/sin-permiso',
          );
        }
      }
    },
  );

  it('valida número, evita duplicados, conserva los datos tras conflicto y muestra el alta', async () => {
    const [plaza] = await administracion();
    campo(plaza, 'numero', '0');
    plaza.requestSubmit();
    http.expectNone(API_URL + '/plazas');
    campo(plaza, 'numero', '15');
    plaza.requestSubmit();
    plaza.requestSubmit();
    const post = peticion('POST', '/plazas');
    expect(post.request.body).toEqual({ numero: 15, planta: -1, tipo: 'NORMAL' });
    expect(vista().textContent).toContain('Creando plaza');
    post.flush({ detail: 'Número duplicado' }, { status: 409, statusText: 'Conflict' });
    expect(vista().textContent).toContain('Número duplicado');
    campo(plaza, 'planta', '-3');
    plaza.requestSubmit();
    peticion('POST', '/plazas').flush(
      { idPlaza: 9, numero: 15, planta: -3, tipo: 'NORMAL', estado: 'LIBRE' },
      { status: 201, statusText: 'Created' },
    );
    expect(vista().textContent).toContain('Plaza 15 creada en planta -3');
  });

  it('respeta la precisión y la fecha de aplicación y vuelve a leer la tarifa vigente', async () => {
    const [, form] = await administracion();
    rellenar(form, {
      precioPorMinuto: '0.01234',
      minCortesia: '0',
      topeMaximo: '8.90',
      fechaAplica: '2099-01-01',
    });
    form.requestSubmit();
    http.expectNone(API_URL + '/tarifas');
    campo(form, 'precioPorMinuto', '0.0123');
    form.requestSubmit();
    const post = peticion('POST', '/tarifas');
    expect(post.request.body).toEqual({
      precioPorMinuto: 0.0123,
      minCortesia: 0,
      topeMaximo: 8.9,
      fechaAplica: '2099-01-01',
    });
    post.flush({ ...tarifa, fechaAplica: '2099-01-01' });
    peticion('GET', '/tarifas/vigente').flush(tarifa);
    expect(vista().textContent).toContain('Tarifa vigente desde 2026-04-01');
    expect(vista().textContent).toContain('fecha de aplicación 2099-01-01');
  });

  it.each(['', '14'])(
    'crea el abono con vínculo opcional "%s" y valida matrícula, ID y fechas',
    async (id) => {
      const [, , form] = await administracion();
      rellenar(form, {
        nombre: 'Ana',
        email: 'ana@example.test',
        matricula: '1234ABC',
        fechaIni: '2026-05-01',
        fechaFin: '2026-04-30',
        idUsuario: '1.2',
      });
      for (const [k, v] of [
        ['matricula', '1234bcd'],
        ['idUsuario', id],
        ['fechaFin', '2026-05-01'],
      ]) {
        form.requestSubmit();
        http.expectNone(API_URL + '/abonados');
        campo(form, k, v);
      }
      form.requestSubmit();
      const post = peticion('POST', '/abonados');
      const dto = {
        nombre: 'Ana',
        email: 'ana@example.test',
        matricula: '1234BCD',
        fechaIni: '2026-05-01',
        fechaFin: '2026-05-01',
        idUsuario: id ? 14 : null,
      };
      expect(post.request.body).toEqual(dto);
      post.flush({ ...dto, idAbonado: 61 });
      expect(vista().textContent).toContain(id ? 'Usuario vinculado 14' : 'Sin usuario vinculado');
    },
  );

  it('consulta los informes con fechas locales y distingue errores, vacíos y ceros reales', async () => {
    sesion();
    await harness.navigateByUrl('/informes');
    const ocupacion = '/informes/ocupacion';
    peticion('GET', ocupacion).flush(null, { status: 503, statusText: 'Unavailable' });
    expect(vista().querySelector('table')).toBeNull();
    function pulsar(texto: string) {
      Array.from(vista().querySelectorAll('button'))
        .find((b) => b.textContent.trim() === texto)!
        .click();
    }
    pulsar('Reintentar ocupación');
    peticion('GET', ocupacion).flush([]);
    expect(vista().textContent).toContain('No hay datos de ocupación');
    pulsar('Actualizar ocupación');
    peticion('GET', ocupacion).flush([{ planta: -1, ocupadas: 2, estanciaMedia: 14.25 }]);
    expect(vista().textContent).toContain('14.25');

    const form = vista().querySelector('form')!;
    const [desde, hasta] = form.querySelectorAll('input');
    desde.value = '2026-05-01T10:00';
    desde.dispatchEvent(new Event('input'));
    hasta.value = '2026-04-01T10:00';
    form.requestSubmit();
    http.expectNone((r) => r.url.endsWith('/recaudacion'));
    hasta.value = '2026-05-02T10:00';
    const consulta = () =>
      http.expectOne((r) => r.method === 'GET' && r.url === API_URL + '/informes/recaudacion');
    form.requestSubmit();
    const anterior = consulta();
    hasta.value = '2026-05-03T10:00';
    form.requestSubmit();
    expect(anterior.cancelled).toBe(true);
    const nueva = consulta();
    expect(nueva.request.params.get('desde')).toBe(desde.value);
    expect(nueva.request.params.get('hasta')).toBe(hasta.value);
    nueva.flush(null, { status: 500, statusText: 'Error' });
    expect(vista().querySelector('[aria-label="Recaudación diaria"]')).toBeNull();
    hasta.value = '2026-06-01T10:00';
    pulsar('Reintentar recaudación');
    const repetida = consulta();
    expect(repetida.request.params.get('hasta')).toBe('2026-05-03T10:00');
    repetida.flush([]);
    expect(vista().textContent).toContain('No hay recaudación registrada');
    form.requestSubmit();
    consulta().flush([{ fecha: '2026-05-02', total: 0 }]);
    expect(vista().querySelector('[aria-label="Recaudación diaria"]')?.textContent).toContain(
      '0.00',
    );
  });

  it('cancela el alta al salir y no conserva el formulario al volver', async () => {
    const [plaza] = await administracion();
    campo(plaza, 'numero', '79');
    plaza.requestSubmit();
    const post = peticion('POST', '/plazas');
    await harness.navigateByUrl('/informes');
    expect(post.cancelled).toBe(true);
    const consulta = peticion('GET', '/informes/ocupacion');
    await harness.navigateByUrl('/administracion');
    expect(consulta.cancelled).toBe(true);
    peticion('GET', '/tarifas/vigente').flush(tarifa);
    expect(vista().querySelector<HTMLInputElement>('[name="numero"]')!.value).toBe('');
  });

  it.each(['cerrar', 'caducar'])('cancela informes al %s la sesión', async (motivo) => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
    sesion('ADMIN', 10);
    await harness.navigateByUrl('/informes');
    const get = peticion('GET', '/informes/ocupacion');
    if (motivo === 'cerrar') vista().querySelector('nav button')!.dispatchEvent(new Event('click'));
    await vi.advanceTimersByTimeAsync(motivo === 'cerrar' ? 10 : 10010);
    await harness.fixture.whenStable();
    expect(get.cancelled).toBe(true);
    expect(TestBed.inject(Router).url).toContain('/login');
    expect(vista().querySelector('table')).toBeNull();
  });
});
