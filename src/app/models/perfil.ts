export type Rol = 'ABONADO' | 'OPERADOR' | 'ADMIN';

interface Acceso {
  readonly ruta: string;
  readonly nombre: string;
}

/** Perfil de acceso al parking. Sus destinos se exponen como una lista de solo lectura. */
class Perfil {
  constructor(private readonly destinos: readonly Acceso[]) {}

  accesos(): readonly Acceso[] {
    return this.destinos;
  }
}

/** Puesto de trabajo que registra entradas, gestiona plazas y cobra estancias. */
class PerfilOperador extends Perfil {
  constructor() {
    super([
      { ruta: '/entrada', nombre: 'Entrada de vehículos' },
      { ruta: '/mapa-plazas', nombre: 'Mapa de plazas' },
      { ruta: '/cajero', nombre: 'Cajero' },
    ]);
  }
}

/** Administración comparte las operaciones del parking y añade las de gestión. */
class PerfilAdministrador extends PerfilOperador {
  override accesos(): readonly Acceso[] {
    return [
      ...super.accesos(),
      { ruta: '/administracion', nombre: 'Administración' },
      { ruta: '/informes', nombre: 'Informes' },
    ];
  }
}

export const perfiles: Record<Rol, Perfil> = {
  ABONADO: new Perfil([{ ruta: '/mis-tickets', nombre: 'Mis tickets' }]),
  OPERADOR: new PerfilOperador(),
  ADMIN: new PerfilAdministrador(),
};
