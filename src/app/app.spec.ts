import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { App } from './app';
import { routes } from './app.routes';
import { Plaza } from './models/plaza';

describe('Portada de Aparkao', () => {
  const url = 'http://localhost:8080/api/v1/plazas/disponibilidad';
  let fixture: ComponentFixture<App>;
  let http: HttpTestingController;
  let pagina: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter(routes), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(App);
    pagina = fixture.nativeElement;
    fixture.detectChanges();
    await TestBed.inject(Router).navigateByUrl('/');
    fixture.detectChanges();
    http.expectOne('http://localhost:8080/api/v1/tarifas/vigente').flush({
      precioPorMinuto: 0.05,
      minCortesia: 10,
      topeMaximo: 15,
    });
    fixture.detectChanges();
  });

  afterEach(() => http.verify());

  it('carga las plazas libres y muestra el recuento en las tres plantas', () => {
    expect(pagina.querySelector('.availability-results')?.getAttribute('aria-busy')).toBe('true');
    expect(pagina.querySelector('.floor-card')).toBeNull();

    const plaza: Plaza = { idPlaza: 1, numero: 1, planta: -1, tipo: 'NORMAL', estado: 'LIBRE' };
    http.expectOne({ method: 'GET', url }).flush([plaza, { ...plaza, idPlaza: 2, planta: -3 }]);
    fixture.detectChanges();

    expect(pagina.querySelector('h1')?.textContent).toContain('Menos vueltas.');
    expect(
      Array.from(pagina.querySelectorAll('.floor-card h3'), (titulo) => titulo.textContent),
    ).toEqual(['Planta -1', 'Planta -2', 'Planta -3']);
    expect(
      Array.from(pagina.querySelectorAll('.availability-number'), (dato) =>
        dato.textContent?.trim(),
      ),
    ).toEqual(['1 plaza libre', '0 plazas libres', '1 plaza libre']);
    expect(pagina.querySelector('.floor-description')?.textContent).toContain('Sin plazas libres');
    expect(pagina.querySelector('.access a[href="/registro"]')?.textContent).toBe('Registrarse');
    expect(pagina.querySelector('.access a')?.getAttribute('href')).toBe('/login');
  });

  it('envía los tipos del backend y cancela las consultas anteriores al cambiar de filtro', () => {
    const inicial = http.expectOne(url);
    const botones = pagina.querySelectorAll<HTMLButtonElement>('.filter');

    botones[1].click();
    const normal = http.expectOne(url + '?tipo=NORMAL');
    expect(inicial.cancelled).toBe(true);

    botones[2].click();
    const movilidad = http.expectOne(url + '?tipo=MOVILIDAD_REDUCIDA');
    expect(normal.cancelled).toBe(true);

    botones[3].click();
    const electrica = http.expectOne(url + '?tipo=ELECTRICA');
    expect(movilidad.cancelled).toBe(true);

    electrica.flush([]);
    fixture.detectChanges();
    expect(botones[3].getAttribute('aria-pressed')).toBe('true');
    expect(pagina.querySelectorAll('.floor-description').length).toBe(3);
  });

  it('muestra un error sin cifras y reintenta con el filtro seleccionado', () => {
    http.expectOne(url).flush([]);
    pagina.querySelectorAll<HTMLButtonElement>('.filter')[3].click();
    const urlFiltrada = url + '?tipo=ELECTRICA';
    http.expectOne(urlFiltrada).flush(null, { status: 503, statusText: 'Service Unavailable' });
    fixture.detectChanges();

    expect(pagina.querySelector('.error-panel')?.textContent).toContain(
      'No se ha podido consultar',
    );
    expect(pagina.querySelector('.floor-card')).toBeNull();

    pagina.querySelector<HTMLButtonElement>('.error-panel button')!.click();
    fixture.detectChanges();
    expect(pagina.textContent).toContain('Consultando disponibilidad');
    http.expectOne(urlFiltrada).flush([]);
    fixture.detectChanges();
    expect(pagina.querySelectorAll('.floor-description').length).toBe(3);
  });
});
