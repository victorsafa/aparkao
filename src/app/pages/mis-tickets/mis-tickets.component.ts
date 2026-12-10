import { DatePipe } from '@angular/common';
import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { PaginaTickets, Ticket } from '../../models/ticket';
import { AuthService } from '../../services/auth.service';
import { TicketService } from '../../services/ticket.service';

import { PaginacionComponent } from '../../components/paginacion.component';
import { ErrorConsultaComponent } from '../../components/error-consulta.component';

@Component({
  imports: [PaginacionComponent, ErrorConsultaComponent, DatePipe, RouterLink],
  templateUrl: './mis-tickets.component.html',
  styleUrl: './mis-tickets.component.css',
})
export class MisTicketsComponent implements OnInit {
  readonly auth = inject(AuthService);
  private readonly tickets = inject(TicketService);
  private readonly destroyRef = inject(DestroyRef);
  readonly pagina = signal<PaginaTickets | null>(null);
  readonly detalle = signal<Ticket | null>(null);
  readonly error = signal('');
  readonly idSeleccionado = signal<number | null>(null);
  private numeroPagina = 0;

  ngOnInit(): void {
    this.cargarPagina(0);
  }

  cargarPagina(numero: number): void {
    this.numeroPagina = numero;
    this.pagina.set(null);
    this.error.set('');
    this.tickets
      .listar(numero)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (pagina) => this.pagina.set(pagina),
        error: () => this.error.set('No se han podido consultar tus tickets.'),
      });
  }

  abrirDetalle(id: number): void {
    this.idSeleccionado.set(id);
    this.error.set('');
    this.tickets
      .detalle(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (ticket) => this.detalle.set(ticket),
        error: () => this.error.set('No se ha podido consultar el detalle.'),
      });
  }

  volverAlListado(): void {
    this.idSeleccionado.set(null);
    this.detalle.set(null);
    this.error.set('');
  }

  reintentar(): void {
    const id = this.idSeleccionado();
    if (id === null) this.cargarPagina(this.numeroPagina);
    else this.abrirDetalle(id);
  }
}
