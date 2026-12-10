import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { API_URL } from '../../services/api';
import { InicioComponent } from './inicio.component';

describe('InicioComponent', () => {
  let component: InicioComponent;
  let fixture: ComponentFixture<InicioComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [InicioComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(InicioComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('agrupa la disponibilidad por planta, también cuando una planta está vacía', () => {
    const http = TestBed.inject(HttpTestingController);
    http
      .expectOne(API_URL + '/plazas/disponibilidad')
      .flush([{ planta: -2 }, { planta: -1 }, { planta: -2 }]);
    http.expectOne(API_URL + '/tarifas/vigente').flush(null);
    fixture.detectChanges();
    const totales = Array.from(
      fixture.nativeElement.querySelectorAll('.availability-number') as NodeListOf<HTMLElement>,
      (nodo) => nodo.textContent.trim(),
    );
    expect(totales).toEqual(['1 plaza libre', '2 plazas libres', '0 plazas libres']);
    http.verify();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
