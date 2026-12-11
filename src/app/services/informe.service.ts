import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { API_URL } from './api';

export interface RecaudacionDiaria {
  fecha: string;
  total: number;
}

export interface OcupacionActual {
  planta: number;
  ocupadas: number;
  estanciaMedia: number;
}

@Injectable({ providedIn: 'root' })
export class InformeService {
  private readonly http = inject(HttpClient);
  private readonly url = API_URL + '/informes';

  recaudacion(desde: string, hasta: string) {
    return this.http.get<RecaudacionDiaria[]>(this.url + '/recaudacion', {
      params: { desde, hasta },
    });
  }

  ocupacion() {
    return this.http.get<OcupacionActual[]>(this.url + '/ocupacion');
  }
}
