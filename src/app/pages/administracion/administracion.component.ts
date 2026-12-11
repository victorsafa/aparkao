import { KeyValuePipe } from '@angular/common';
import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { Observable, Subscription } from 'rxjs';
import { nombresTipo, TipoPlaza } from '../../models/plaza';
import { Tarifa } from '../../models/tarifa';
import { AbonadoService } from '../../services/abonado.service';
import { AuthService } from '../../services/auth.service';
import { mensajeError } from '../../services/error-api';
import { PlazaService } from '../../services/plaza.service';
import { TarifaService } from '../../services/tarifa.service';

class EstadoAlta {
  readonly enviando = signal(false);
  readonly error = signal('');
  readonly exito = signal('');
}

@Component({
  imports: [KeyValuePipe, RouterLink],
  templateUrl: './administracion.component.html',
  styleUrl: '../operaciones.css',
})
export class AdministracionComponent implements OnInit {
  readonly auth = inject(AuthService);
  private readonly plazas = inject(PlazaService);
  private readonly tarifas = inject(TarifaService);
  private readonly abonados = inject(AbonadoService);
  private readonly destroyRef = inject(DestroyRef);
  readonly tipos = nombresTipo;
  readonly plaza = new EstadoAlta();
  readonly tarifa = new EstadoAlta();
  readonly abonado = new EstadoAlta();
  readonly vigente = signal<Tarifa | null>(null);
  readonly errorVigente = signal('');
  private consulta?: Subscription;

  ngOnInit() {
    this.consultarVigente();
  }

  consultarVigente() {
    this.consulta?.unsubscribe();
    this.vigente.set(null);
    this.errorVigente.set('');
    this.consulta = this.tarifas
      .obtenerTarifaVigente()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (t) => this.vigente.set(t),
        error: (e) =>
          this.errorVigente.set(mensajeError(e, 'No se pudo consultar la tarifa vigente.')),
      });
  }

  crearPlaza(form: HTMLFormElement) {
    const datos = new FormData(form);
    const peticion = this.plazas.crear({
      numero: Number(datos.get('numero')),
      planta: Number(datos.get('planta')),
      tipo: datos.get('tipo') as TipoPlaza,
    });
    this.enviar(
      form,
      this.plaza,
      peticion,
      (p) => `Plaza ${p.numero} creada en planta ${p.planta} · ${p.estado}.`,
    );
  }

  crearTarifa(form: HTMLFormElement) {
    const datos = new FormData(form);
    const peticion = this.tarifas.crear({
      precioPorMinuto: Number(datos.get('precioPorMinuto')),
      minCortesia: Number(datos.get('minCortesia')),
      topeMaximo: Number(datos.get('topeMaximo')),
      fechaAplica: String(datos.get('fechaAplica')),
    });
    this.enviar(form, this.tarifa, peticion, (t) => {
      this.consultarVigente();
      return `Tarifa ${t.idTarifa} creada con fecha de aplicación ${t.fechaAplica}.`;
    });
  }

  crearAbonado(form: HTMLFormElement) {
    const datos = new FormData(form);
    const peticion = this.abonados.crear({
      nombre: String(datos.get('nombre')).trim(),
      email: String(datos.get('email')).trim(),
      matricula: String(datos.get('matricula')).toUpperCase(),
      fechaIni: String(datos.get('fechaIni')),
      fechaFin: String(datos.get('fechaFin')),
      idUsuario: datos.get('idUsuario') ? Number(datos.get('idUsuario')) : null,
    });
    this.enviar(form, this.abonado, peticion, (a) => {
      const vinculo =
        a.idUsuario === null ? 'Sin usuario vinculado' : 'Usuario vinculado ' + a.idUsuario;
      return `Abono ${a.idAbonado} creado para ${a.matricula}, del ${a.fechaIni} al ${a.fechaFin}. ${vinculo}.`;
    });
  }

  /** Comparte validación, bloqueo y respuesta entre los tres formularios de alta. */
  private enviar<T>(
    form: HTMLFormElement,
    estado: EstadoAlta,
    peticion: Observable<T>,
    resultado: (dato: T) => string,
  ) {
    if (estado.enviando() || !this.auth.tokenVigente() || !form.reportValidity()) return;
    estado.enviando.set(true);
    estado.error.set('');
    estado.exito.set('');
    peticion.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (dato) => {
        estado.exito.set(resultado(dato));
        estado.enviando.set(false);
        form.reset();
      },
      error: (e) => {
        estado.enviando.set(false);
        estado.error.set(mensajeError(e, 'No se pudo confirmar el alta.'));
      },
    });
  }
}
