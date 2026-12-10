export type TipoPlaza = 'NORMAL' | 'MOVILIDAD_REDUCIDA' | 'ELECTRICA';
export type EstadoPlaza = 'LIBRE' | 'OCUPADA' | 'BLOQUEADA';

export interface Plaza {
  idPlaza: number;
  numero: number;
  planta: number;
  tipo: TipoPlaza;
  estado: EstadoPlaza;
}

export const nombresTipo: Record<TipoPlaza, string> = {
  NORMAL: 'Normal',
  MOVILIDAD_REDUCIDA: 'Movilidad reducida',
  ELECTRICA: 'Eléctrica',
};

export interface FiltrosPlaza {
  planta: number | null;
  tipo: TipoPlaza | null;
  estado: EstadoPlaza | null;
}

export interface PaginaPlazas {
  content: Plaza[];
  number: number;
  totalPages: number;
}
