import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from '../../app.routes';
import { AuthService } from '../../services/auth.service';
import { RegistroComponent } from './registro.component';

describe('Registro de usuarios', () => {
  const url = 'http://localhost:8080/api/v1/auth/registro';
  const datos = { nombre: 'Prueba', email: 'prueba@example.test', contrasena: ' con espacios ' };
  const valores = { ...datos, confirmacion: datos.contrasena };
  let http: HttpTestingController;
  let harness: RouterTestingHarness;
  let registro: RegistroComponent;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [provideRouter(routes), provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    harness = await RouterTestingHarness.create();
    registro = await harness.navigateByUrl('/registro', RegistroComponent);
  });

  afterEach(() => http.verify());

  it('valida campos obligatorios, formato, longitudes, bytes y coincidencia antes del envío', () => {
    registro.registrar();
    expect(registro.formulario.invalid).toBe(true);
    for (const cambio of [
      { nombre: '   ' },
      { nombre: 'a'.repeat(101) },
      { email: 'sin-arroba' },
      { email: 'a@' + 'b.'.repeat(74) + 'es' },
      ...['corta', '        ', 'a'.repeat(73), 'á'.repeat(37)].map((contrasena) => ({
        contrasena,
        confirmacion: contrasena,
      })),
      { confirmacion: datos.contrasena.trim() },
    ]) {
      registro.formulario.setValue({ ...valores, ...cambio });
      registro.registrar();
      expect(registro.formulario.invalid).toBe(true);
    }
    http.expectNone(url);
    registro.formulario.setValue({
      ...valores,
      contrasena: 'á'.repeat(36),
      confirmacion: 'á'.repeat(36),
    });
    expect(registro.formulario.valid).toBe(true);
  });

  it('envía solo los tres campos una vez y muestra el éxito en login sin abrir sesión', async () => {
    const pagina = harness.routeNativeElement!;
    for (const [campo, valor] of Object.entries(valores)) {
      const input = pagina.querySelector<HTMLInputElement>('#' + campo)!;
      input.value = valor;
      input.dispatchEvent(new Event('input'));
    }
    const boton = pagina.querySelector('button')!;
    boton.click();
    registro.registrar();
    harness.detectChanges();
    expect(boton.disabled).toBe(true);
    const peticion = http.expectOne({ method: 'POST', url });
    expect(peticion.request.body).toEqual(datos);
    peticion.flush(
      { idUsuario: 1, nombre: datos.nombre, email: datos.email, rol: 'ABONADO' },
      { status: 201, statusText: 'Created' },
    );
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(TestBed.inject(Router).url).toBe('/login');
    expect(harness.routeNativeElement!.querySelector('[role=status]')?.textContent).toContain(
      'Cuenta creada correctamente',
    );
    expect(TestBed.inject(AuthService).sesionActiva()).toBe(false);
  });

  it('explica el 409 por correo duplicado y permite corregir y reenviar', () => {
    registro.formulario.setValue(valores);
    registro.registrar();
    http
      .expectOne(url)
      .flush(
        { title: 'Elemento duplicado', detail: 'Ya existe una cuenta con ese correo electrónico' },
        { status: 409, statusText: 'Conflict' },
      );
    harness.detectChanges();
    expect(harness.routeNativeElement!.querySelector('[role=alert]')?.textContent).toContain(
      'Ya existe una cuenta',
    );
    expect(harness.routeNativeElement!.querySelector('button')?.disabled).toBe(false);
    registro.campos.email.setValue('otro@example.test');
    registro.registrar();
    const segundo = http.expectOne(url);
    expect(segundo.request.body.email).toBe('otro@example.test');
    segundo.error(new ProgressEvent('error'));
    expect(registro.error()).toContain('conectar con el servidor');
  });
});
