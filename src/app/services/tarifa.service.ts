import { API_URL } from './api';
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Tarifa } from '../models/tarifa';

@Injectable({
  providedIn: 'root',
})
export class TarifaService {
  private url = API_URL + '/tarifas';

  constructor(private http: HttpClient) {}

  crear(datos: Omit<Tarifa, 'idTarifa'>) {
    return this.http.post<Tarifa>(this.url, datos);
  }

  obtenerTarifaVigente(): Observable<Tarifa> {
    return this.http.get<Tarifa>(this.url + '/vigente');
  }
}
