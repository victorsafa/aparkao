import { HttpErrorResponse } from '@angular/common/http';
import { DatePipe } from '@angular/common';
import { Component, DestroyRef, effect, inject, OnInit, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { interval, Subscription } from 'rxjs';
import { ImporteTicket, Promocion, Ticket } from '../../models/ticket';
import { AuthService } from '../../services/auth.service';
import { mensajeError } from '../../services/error-api';
import { TicketService } from '../../services/ticket.service';
import { ListadoTicketsComponent } from './listado-tickets.component';

@Component({
  imports: [DatePipe, FormsModule, RouterLink, ListadoTicketsComponent],
  templateUrl: './cajero.component.html',
  styleUrl: '../operaciones.css',
})
export class CajeroComponent implements OnInit {
  readonly auth = inject(AuthService);
  private readonly tickets = inject(TicketService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly listado = viewChild(ListadoTicketsComponent);
  private reloj?: Subscription;
  private lectura?: Subscription;
  matricula = '';
  idPromocion: number | null = null;
  readonly seleccion = signal('');
  readonly importe = signal<ImporteTicket | null>(null);
  readonly actualizado = signal<Date | null>(null);
  readonly cargando = signal(false);
  readonly desactualizado = signal(false);
  readonly errorImporte = signal('');
  readonly promociones = signal<Promocion[] | null>(null);
  readonly errorPromociones = signal('');
  readonly operacion = signal<'' | 'descuento' | 'pago'>('');
  readonly aviso = signal('');
  readonly errorOperacion = signal('');
  readonly recibo = signal<Ticket | null>(null);

  constructor() {
    this.destroyRef.onDestroy(() => this.pararRefresco());
    effect(() => {
      if (!this.auth.sesionActiva()) this.pararRefresco();
    });
  }

  ngOnInit() {
    this.cargarPromociones();
  }

  cargarPromociones() {
    this.errorPromociones.set('');
    this.tickets
      .promociones()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (datos) =>
          this.promociones.set([...datos].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))),
        error: (e) =>
          this.errorPromociones.set(mensajeError(e, 'No se pudieron cargar las promociones.')),
      });
  }

  seleccionar() {
    const matricula = this.matricula.trim().toUpperCase();
    if (this.operacion() || !this.auth.tokenVigente()) return;
    if (this.cargando() && matricula === this.seleccion()) return;
    this.pararRefresco();
    this.seleccion.set(matricula);
    this.importe.set(null);
    this.actualizado.set(null);
    this.desactualizado.set(false);
    this.idPromocion = null;
    this.aviso.set('');
    this.errorOperacion.set('');
    this.errorImporte.set('');
    this.recibo.set(null);
    this.iniciarRefresco();
  }

  /** Lee ahora y cada 15 segundos mientras se mantiene la selección. */
  private iniciarRefresco() {
    if (!this.auth.tokenVigente()) return;
    this.reloj = interval(15_000).subscribe(() => this.consultarImporte());
    this.consultarImporte();
  }

  private consultarImporte() {
    if (this.cargando() || !this.auth.tokenVigente()) return;
    this.cargando.set(true);
    this.lectura = this.tickets.importe(this.seleccion()).subscribe({
      next: (datos) => {
        this.cargando.set(false);
        const anterior = this.importe();
        if (anterior && anterior.idTicket !== datos.idTicket) {
          this.terminarConsulta('La estancia ha cambiado. Consulta de nuevo la matrícula.');
          return;
        }
        this.importe.set(datos);
        this.actualizado.set(new Date());
        this.desactualizado.set(false);
        this.errorImporte.set('');
      },
      error: (e) => {
        this.cargando.set(false);
        if (e.status === 404) {
          this.terminarConsulta('No hay ticket abierto para esta matrícula.');
        } else {
          this.desactualizado.set(true);
          this.errorImporte.set(mensajeError(e, 'No se pudo actualizar el importe.'));
          if ([400, 401, 403].includes(e.status)) this.pararRefresco();
        }
      },
    });
  }

  private terminarConsulta(mensaje: string) {
    this.pararRefresco();
    this.importe.set(null);
    this.actualizado.set(null);
    this.errorImporte.set(mensaje);
  }

  /** Cancela tanto los siguientes turnos como la lectura que esté en curso. */
  private pararRefresco() {
    this.reloj?.unsubscribe();
    this.lectura?.unsubscribe();
    this.cargando.set(false);
  }

  private iniciarOperacion(tipo: 'descuento' | 'pago') {
    this.pararRefresco();
    this.operacion.set(tipo);
    this.errorOperacion.set('');
    this.aviso.set('');
    this.desactualizado.set(true);
  }

  private puedeOperar() {
    return !this.operacion() && !this.desactualizado() && !!this.auth.tokenVigente();
  }

  aplicarDescuento() {
    const datos = this.importe();
    const elegida = this.promociones()?.find((p) => p.idPromocion === this.idPromocion);
    if (!datos || !elegida || !this.puedeOperar()) return;
    this.iniciarOperacion('descuento');
    this.tickets
      .aplicarDescuento(datos.idTicket, elegida.idPromocion)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (promo) => {
          // Una promoción confirmada queda asociada a un único ticket.
          this.promociones.update(
            (lista) => lista?.filter((p) => p.idPromocion !== promo.idPromocion) ?? null,
          );
          this.aviso.set('Descuento aplicado: ' + promo.nombre + '.');
          this.idPromocion = null;
          this.listado()?.cargarPagina();
          this.operacion.set('');
          this.iniciarRefresco();
        },
        error: (e) => this.falloOperacion(e),
      });
  }

  /** Confirma la estimación y presenta el importe definitivo del ticket devuelto. */
  pagar() {
    const datos = this.importe();
    if (!datos || !this.puedeOperar()) return;
    const pregunta = `¿Cobrar la estancia de ${datos.matricula}? Importe consultado: ${datos.importe.toFixed(2)} €. El servidor calculará el importe definitivo.`;
    if (!window.confirm(pregunta)) return;
    if (!this.auth.tokenVigente()) return;
    this.iniciarOperacion('pago');
    this.tickets
      .pagar(datos.matricula)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (ticket) => {
          this.recibo.set(ticket);
          this.operacion.set('');
          this.seleccion.set('');
          this.importe.set(null);
          this.actualizado.set(null);
          this.listado()?.cargarPagina();
        },
        error: (e) => this.falloOperacion(e),
      });
  }

  private falloOperacion(e: HttpErrorResponse) {
    this.errorOperacion.set(
      mensajeError(e, 'No se pudo confirmar la operación. Revisa el ticket.'),
    );
    this.operacion.set('');
    if (e.status === 401 || e.status === 403) return;
    this.listado()?.cargarPagina();
    this.iniciarRefresco();
  }
}
