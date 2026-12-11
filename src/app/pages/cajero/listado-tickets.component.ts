import { DatePipe } from '@angular/common';
import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';
import { FiltrosTicket, PaginaTickets, Ticket } from '../../models/ticket';
import { mensajeError } from '../../services/error-api';
import { TicketService } from '../../services/ticket.service';

import { PaginacionComponent } from '../../components/paginacion.component';
import { ErrorConsultaComponent } from '../../components/error-consulta.component';

@Component({
  selector: 'app-listado-tickets',
  imports: [PaginacionComponent, ErrorConsultaComponent, DatePipe, FormsModule],
  templateUrl: './listado-tickets.component.html',
  styleUrl: '../operaciones.css',
})
export class ListadoTicketsComponent implements OnInit, OnDestroy {
  private readonly tickets = inject(TicketService);
  filtros: FiltrosTicket = { estado: '', matricula: '', desde: '', hasta: '', planta: '' };
  size = 20;
  private filtrosAplicados = this.filtros;
  private tamanoAplicado = 20;
  private numero = 0;
  private consulta?: Subscription;
  private consultaDetalle?: Subscription;
  readonly pagina = signal<PaginaTickets | null>(null);
  readonly detalle = signal<Ticket | null>(null);
  readonly cargandoDetalle = signal(false);
  readonly error = signal('');
  readonly errorDetalle = signal('');

  ngOnInit() {
    this.buscar();
  }

  buscar() {
    this.filtrosAplicados = { ...this.filtros };
    this.tamanoAplicado = this.size;
    this.cargarPagina(0);
  }

  cargarPagina(numero = this.numero) {
    this.consulta?.unsubscribe();
    this.cerrarDetalle();
    this.numero = numero;
    this.pagina.set(null);
    this.error.set('');
    this.consulta = this.tickets
      .listar(numero, this.tamanoAplicado, this.filtrosAplicados)
      .subscribe({
        next: (pagina) => {
          if (numero > 0 && numero >= pagina.totalPages) {
            this.cargarPagina(Math.max(0, pagina.totalPages - 1));
          } else {
            this.pagina.set(pagina);
          }
        },
        error: (e) => this.error.set(mensajeError(e, 'No se pudieron cargar los tickets.')),
      });
  }

  abrirDetalle(id: number) {
    this.cerrarDetalle();
    this.cargandoDetalle.set(true);
    this.consultaDetalle = this.tickets.detalle(id).subscribe({
      next: (ticket) => {
        this.detalle.set(ticket);
        this.cargandoDetalle.set(false);
      },
      error: (e) => {
        this.errorDetalle.set(mensajeError(e, 'No se pudo cargar el detalle.'));
        this.cargandoDetalle.set(false);
      },
    });
  }

  cerrarDetalle() {
    this.consultaDetalle?.unsubscribe();
    this.detalle.set(null);
    this.errorDetalle.set('');
    this.cargandoDetalle.set(false);
  }

  ngOnDestroy() {
    this.consulta?.unsubscribe();
    this.consultaDetalle?.unsubscribe();
  }
}
