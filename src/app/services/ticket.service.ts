import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import {
  CrearEntrada,
  FiltrosTicket,
  ImporteTicket,
  Promocion,
  PaginaTickets,
  Ticket,
} from '../models/ticket';
import { API_URL } from './api';

/** Centraliza las consultas y operaciones sobre tickets y promociones. */
@Injectable({ providedIn: 'root' })
export class TicketService {
  private readonly http = inject(HttpClient);
  private readonly url = API_URL + '/tickets';

  crearEntrada(datos: CrearEntrada) {
    return this.http.post<Ticket>(this.url + '/entrada', datos);
  }

  listar(page: number, size = 20, filtros?: FiltrosTicket) {
    const params: Record<string, string | number> = { page, size };
    for (const [campo, valor] of Object.entries(filtros ?? {})) {
      if (valor) params[campo] = valor;
    }
    return this.http.get<PaginaTickets>(this.url, { params });
  }

  detalle(id: number) {
    return this.http.get<Ticket>(this.url + '/' + id);
  }

  importe(matricula: string) {
    return this.http.get<ImporteTicket>(
      this.url + '/' + encodeURIComponent(matricula) + '/importe',
    );
  }

  promociones() {
    return this.http.get<Promocion[]>(API_URL + '/promociones');
  }

  aplicarDescuento(id: number, idPromocion: number) {
    return this.http.post<Promocion>(this.url + '/' + id + '/descuentos', { idPromocion });
  }

  pagar(matricula: string) {
    return this.http.post<Ticket>(this.url + '/pagar', { matricula });
  }
}
