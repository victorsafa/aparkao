import { API_URL } from './api';
import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { FiltrosPlaza, PaginaPlazas, Plaza, TipoPlaza } from '../models/plaza';

@Injectable({
  providedIn: 'root',
})
export class PlazaService {
  private readonly url = API_URL + '/plazas';

  constructor(private http: HttpClient) {}

  crear(datos: Pick<Plaza, 'numero' | 'planta' | 'tipo'>) {
    return this.http.post<Plaza>(this.url, datos);
  }

  listar(filtros: FiltrosPlaza, page: number) {
    const params: Record<string, string | number> = { page, size: 20 };
    if (filtros.planta !== null) params['planta'] = filtros.planta;
    if (filtros.tipo !== null) params['tipo'] = filtros.tipo;
    if (filtros.estado !== null) params['estado'] = filtros.estado;
    return this.http.get<PaginaPlazas>(this.url, { params });
  }

  cambiarEstado(id: number, estado: 'LIBRE' | 'BLOQUEADA') {
    return this.http.patch<Plaza>(this.url + '/' + id + '/estado', { estado });
  }

  consultarDisponibilidad(tipo: TipoPlaza | null): Observable<Plaza[]> {
    return this.http.get<Plaza[]>(this.url + '/disponibilidad', {
      params: tipo === null ? {} : { tipo },
    });
  }
}
