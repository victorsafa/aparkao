import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { API_URL } from './api';

interface CrearAbonado {
  nombre: string;
  email: string;
  matricula: string;
  fechaIni: string;
  fechaFin: string;
  idUsuario: number | null;
}

@Injectable({ providedIn: 'root' })
export class AbonadoService {
  private readonly http = inject(HttpClient);

  crear(datos: CrearAbonado) {
    return this.http.post<CrearAbonado & { idAbonado: number }>(API_URL + '/abonados', datos);
  }
}
