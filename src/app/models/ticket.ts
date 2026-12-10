import { Plaza, TipoPlaza } from './plaza';

export interface CrearEntrada {
  matricula: string;
  tipo: TipoPlaza;
}

export interface Ticket {
  idTicket: number;
  matricula: string;
  estado: 'ACTIVO' | 'PAGADO';
  horaEntrada: string;
  horaSalida: string | null;
  minutos: number | null;
  importe: number | null;
  plaza: Plaza;
  descuento: number | null;
  importeDes: number | null;
  promociones: Promocion[];
}

export interface PaginaTickets {
  content: Ticket[];
  number: number;
  totalPages: number;
}

export interface ImporteTicket {
  idTicket: number;
  matricula: string;
  importe: number;
}

export interface Promocion {
  idPromocion: number;
  nombre: string;
  tipo: 'GIMNASIO' | 'CINE' | 'MANUAL';
  minDescuento: number;
  activa: boolean;
}

export interface FiltrosTicket {
  estado: Ticket['estado'] | '';
  matricula: string;
  desde: string;
  hasta: string;
  planta: string;
}
