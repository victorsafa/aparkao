import { TestBed } from '@angular/core/testing';
import { App } from './app';

describe('Portada de Aparkao', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [App] }).compileComponents();
  });

  it('muestra las tres plantas sin inventar disponibilidad real', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const pagina = fixture.nativeElement as HTMLElement;
    expect(pagina.querySelector('h1')?.textContent).toContain('Menos vueltas.');
    expect(pagina.querySelectorAll('.floor-card').length).toBe(3);
    expect(pagina.querySelectorAll('.availability-number').length).toBe(0);
    expect(pagina.querySelectorAll('.floor-description')[0].textContent).toContain(
      'Pendiente de consultar',
    );
    expect(pagina.querySelectorAll('.access button:disabled').length).toBe(2);
  });

  it('permite probar los filtros e identifica el caso sin plazas libres', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const pagina = fixture.nativeElement as HTMLElement;
    pagina.querySelector<HTMLButtonElement>('.demo-toggle')!.click();
    await fixture.whenStable();
    expect(pagina.querySelector('.notice')?.textContent).toContain('cifras son ficticias');
    expect(pagina.querySelector('.availability-number')?.textContent).toContain('31');
    const botones = pagina.querySelectorAll<HTMLButtonElement>('.filter');
    botones[3].click();
    await fixture.whenStable();
    expect(botones[3].getAttribute('aria-pressed')).toBe('true');
    expect(pagina.querySelectorAll('.availability-number')[0].textContent).toContain('4');
    expect(pagina.querySelectorAll('.floor-description')[2].textContent).toContain(
      'Sin plazas libres',
    );
    pagina.querySelector<HTMLButtonElement>('.demo-toggle')!.click();
    await fixture.whenStable();
    expect(pagina.querySelector('.notice')).toBeNull();
    expect(pagina.querySelectorAll('.availability-number').length).toBe(0);
    expect(pagina.querySelector('.floor-description')?.textContent).toContain(
      'Pendiente de consultar',
    );
  });

  it('muestra carga y error sin mostrar cifras antiguas', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.componentInstance.estado.set('cargando');
    await fixture.whenStable();
    const pagina = fixture.nativeElement as HTMLElement;
    expect(pagina.querySelector('.availability-results')?.getAttribute('aria-busy')).toBe('true');
    expect(pagina.textContent).toContain('Consultando disponibilidad');
    expect(pagina.querySelector('.floor-card')).toBeNull();
    fixture.componentInstance.estado.set('error');
    await fixture.whenStable();
    expect(pagina.querySelector('.error-panel')?.textContent).toContain(
      'No se ha podido consultar',
    );
    expect(pagina.querySelector('.floor-card')).toBeNull();
  });
});
