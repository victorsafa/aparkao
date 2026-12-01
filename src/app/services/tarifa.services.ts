import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Tarifa } from '../models/tarifa';

@Injectable({
  providedIn: 'root',
})
export class TarifaService {
  private url = 'http://localhost:8080/api/v1/tarifas';

  constructor(private http: HttpClient) {}

  obtenerTarifaVigente(): Observable<Tarifa> {
    return this.http.get<Tarifa>(this.url + '/vigente');
  }
}
