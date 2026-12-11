import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from '../../app.routes';
import { authInterceptor } from '../../interceptors/auth.interceptor';
import { API_URL } from '../../services/api';
import { CajeroComponent } from './cajero.component';
import { By } from '@angular/platform-browser';
import { ListadoTicketsComponent } from './listado-tickets.component';

describe('Cajero', () => {
  const tickets = API_URL + '/tickets';
  const matricula = '1234BCD';
  const importeUrl = tickets + '/' + matricula + '/importe';
  const importe = { matricula, idTicket: 5, importe: 1.25 };
  const promo = {
    idPromocion: 8,
    nombre: 'Sesión de cine',
    tipo: 'CINE',
    minDescuento: 30,
    activa: true,
  };
  const paginaVacia = { content: [], number: 0, totalPages: 0 };
  let http: HttpTestingController;
  let harness: RouterTestingHarness;
  let cajero: CajeroComponent;

  function sesion(rol: string, segundos = 3600) {
    const exp = Math.floor(Date.now() / 1000) + segundos;
    sessionStorage.setItem(
      'aparkao.token',
      'a.' + btoa(JSON.stringify({ rol, exp })).replace(/=+$/, '') + '.b',
    );
  }

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpTestingController);
    harness = await RouterTestingHarness.create();
    vi.useFakeTimers({
      toFake: ['Date', 'setInterval', 'clearInterval', 'setTimeout', 'clearTimeout'],
    });
  });

  afterEach(() => {
    http.verify();
    vi.restoreAllMocks();
    vi.useRealTimers();
    sessionStorage.removeItem('aparkao.token');
  });

  function pagina() {
    return http.expectOne({ method: 'GET', url: tickets + '?page=0&size=20' });
  }

  async function abrir(rol = 'OPERADOR', segundos = 3600, catalogo = [promo]) {
    sesion(rol, segundos);
    cajero = await harness.navigateByUrl('/cajero', CajeroComponent);
    http.expectOne({ method: 'GET', url: API_URL + '/promociones' }).flush(catalogo);
    pagina().flush(paginaVacia);
    cajero.matricula = matricula;
    cajero.seleccionar();
    return http.expectOne({ method: 'GET', url: importeUrl });
  }

  function vista() {
    harness.detectChanges();
    return harness.routeNativeElement!.textContent;
  }

  it.each(['OPERADOR', 'ADMIN'])('muestra el enlace para %s', async (rol) => {
    sesion(rol);
    await harness.navigateByUrl('/');
    http.expectOne(API_URL + '/plazas/disponibilidad').flush([]);
    http.expectOne(API_URL + '/tarifas/vigente').flush(null);
    harness.detectChanges();
    expect(harness.routeNativeElement!.querySelector('a[href="/cajero"]')?.textContent).toBe(
      'Cajero',
    );
  });

  it.each(['ABONADO', 'sin sesión'])('protege ruta y menú para %s', async (rol) => {
    if (rol === 'ABONADO') sesion(rol);
    await harness.navigateByUrl('/');
    http.expectOne(API_URL + '/plazas/disponibilidad').flush([]);
    http.expectOne(API_URL + '/tarifas/vigente').flush(null);
    expect(harness.routeNativeElement!.querySelector('a[href="/cajero"]')).toBeNull();
    await harness.navigateByUrl('/cajero');
    expect(TestBed.inject(Router).url).toContain(rol === 'ABONADO' ? '/sin-permiso' : '/login');
  });

  it('mantiene los filtros al paginar y cancela el detalle anterior', async () => {
    (await abrir('ADMIN')).flush(importe);
    const listado: ListadoTicketsComponent = harness.routeDebugElement!.query(
      By.directive(ListadoTicketsComponent),
    ).componentInstance;
    listado.filtros = {
      matricula,
      estado: 'ACTIVO',
      planta: '-2',
      desde: '2026-01-03T10:15',
      hasta: '2026-02-01T00:00',
    };
    listado.size = 5;
    listado.buscar();
    for (const n of [0, 1]) {
      if (n) listado.cargarPagina(n);
      const req = http.expectOne((r) => r.url === tickets && r.method === 'GET');
      const params = req.request.params;
      for (const [k, v] of Object.entries(listado.filtros)) expect(params.get(k)).toBe(v);
      expect(params.get('page')).toBe(String(n));
      expect(params.get('size')).toBe('5');
      req.flush({ content: [], number: n, totalPages: 2 });
    }
    listado.abrirDetalle(4);
    const anterior = http.expectOne(tickets + '/4');
    listado.abrirDetalle(5);
    expect(anterior.cancelled).toBe(true);
    http.expectOne(tickets + '/5').flush({
      ...importe,
      estado: 'ACTIVO',
      horaEntrada: '2026-01-03T10:15',
      minutos: null,
      importe: null,
      plaza: { numero: 2, planta: -2 },
      promociones: [promo],
      descuento: 30,
      importeDes: null,
    });
    expect(vista()).toContain('Importe pendiente');
  });

  it('omite ticks ocupados, cancela al seleccionar y marca importes antiguos', async () => {
    const primera = await abrir();
    vi.advanceTimersByTime(30000);
    http.expectNone(importeUrl);
    cajero.matricula = '4567BCD';
    cajero.seleccionar();
    expect(primera.cancelled).toBe(true);
    const url = tickets + '/4567BCD/importe';
    http.expectOne(url).flush({ ...importe, matricula: cajero.matricula });
    const hora = cajero.actualizado();
    vi.advanceTimersByTime(15000);
    http.expectOne(url).flush(null, { status: 503, statusText: 'Unavailable' });
    expect(vista()).toContain('Importe desactualizado');
    expect(cajero.actualizado()).toBe(hora);
    cajero.pagar();
    vi.advanceTimersByTime(15000);
    http.expectOne(url).flush(null, { status: 404, statusText: 'Not Found' });
    expect(vista()).toContain('No hay ticket abierto');
    vi.advanceTimersByTime(30000);
    http.expectNone(url);
  });

  it('ordena las promociones y retira solo la confirmada por el servidor', async () => {
    const otra = { ...promo, idPromocion: 9, nombre: 'Abono de gimnasio' };
    (await abrir('OPERADOR', 3600, [promo, otra])).flush(importe);
    expect(cajero.promociones()?.map((p) => p.idPromocion)).toEqual([9, 8]);
    cajero.idPromocion = 8;
    cajero.aplicarDescuento();
    http.expectOne(tickets + '/5/descuentos').flush(promo);
    pagina().flush(paginaVacia);
    http.expectOne(importeUrl).flush(importe);
    expect(cajero.promociones()).toEqual([otra]);
    cajero.idPromocion = 8;
    cajero.aplicarDescuento();
    http.expectNone(tickets + '/5/descuentos');
  });

  it('coordina descuento y pago, confirma el total y muestra el recibo del servidor', async () => {
    (await abrir()).flush(importe);
    vi.advanceTimersByTime(15000);
    const antigua = http.expectOne(importeUrl);
    cajero.idPromocion = 8;
    cajero.aplicarDescuento();
    cajero.aplicarDescuento();
    expect(antigua.cancelled).toBe(true);
    const descuento = http.expectOne({ method: 'POST', url: tickets + '/5/descuentos' });
    expect(descuento.request.body).toEqual({ idPromocion: 8 });
    vi.advanceTimersByTime(30000);
    http.expectNone(importeUrl);
    descuento.flush(promo);
    pagina().flush(paginaVacia);
    http.expectOne(importeUrl).flush({ ...importe, importe: 0.25 });
    expect(vista()).toContain('Descuento aplicado');
    const confirmar = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValue(true);
    cajero.pagar();
    http.expectNone(tickets + '/pagar');
    cajero.pagar();
    cajero.pagar();
    expect(confirmar).toHaveBeenLastCalledWith(expect.stringContaining(matricula));
    expect(confirmar).toHaveBeenLastCalledWith(expect.stringContaining('0.25'));
    const pago = http.expectOne({ method: 'POST', url: tickets + '/pagar' });
    expect(pago.request.body).toEqual({ matricula });
    vi.advanceTimersByTime(30000);
    http.expectNone(importeUrl);
    pago.flush({
      ...importe,
      importe: 0.3,
      estado: 'PAGADO',
      minutos: 40,
      descuento: 30,
      importeDes: 0.75,
      horaSalida: '2026-01-03T11:00',
      plaza: { numero: 2, planta: -2, estado: 'LIBRE' },
    });
    pagina().flush(paginaVacia);
    expect(vista()).toContain('Importe definitivo 0.30 €');
    expect(vista()).toContain('LIBRE');
    vi.advanceTimersByTime(45000);
    http.expectNone(importeUrl);
  });

  it.each(['pago', 'descuento'])('tras un fallo de %s solo repite lecturas', async (tipo) => {
    (await abrir()).flush(importe);
    if (tipo === 'pago') {
      vi.spyOn(window, 'confirm').mockReturnValue(true);
      cajero.pagar();
    } else {
      cajero.idPromocion = 8;
      cajero.aplicarDescuento();
    }
    http
      .expectOne((r) => r.method === 'POST')
      .flush({ detail: 'Revise el ticket' }, { status: 409, statusText: 'Conflict' });
    pagina().flush(paginaVacia);
    http.expectOne(importeUrl).flush(importe);
    vi.advanceTimersByTime(15000);
    http.expectOne(importeUrl).flush(importe);
    expect(vista()).toContain('Revise el ticket');
  });

  it.each(['salir', 'cerrar sesión', 'caducar'])(
    'cancela el GET y el reloj al %s',
    async (caso) => {
      const lectura = await abrir('OPERADOR', 10);
      if (caso === 'salir') await harness.navigateByUrl('/entrada');
      if (caso === 'cerrar sesión') cajero.auth.cerrarSesion();
      if (caso === 'caducar') await vi.advanceTimersByTimeAsync(10000);
      await vi.advanceTimersByTimeAsync(5);
      await harness.fixture.whenStable();
      expect(lectura.cancelled).toBe(true);
      vi.advanceTimersByTime(30000);
      http.expectNone(importeUrl);
    },
  );

  it.each([401, 403])('mantiene la redirección para HTTP %s', async (status) => {
    (await abrir()).flush(null, { status, statusText: 'Denegado' });
    await vi.advanceTimersByTimeAsync(5);
    await harness.fixture.whenStable();
    expect(TestBed.inject(Router).url).toContain(status === 401 ? '/login' : '/sin-permiso');
    vi.advanceTimersByTime(30000);
    http.expectNone(importeUrl);
  });
});
