import { Component, signal } from '@angular/core';

type TipoPlaza = 'todas' | 'normal' | 'movilidad' | 'cargador';
type EstadoConsulta = 'pendiente' | 'cargando' | 'error' | 'listo';

@Component({
  selector: 'app-inicio',
  standalone: true,
  imports: [],
  templateUrl: './inicio.component.html',
  styleUrl: './inicio.component.css',
})
export class InicioComponent {
  readonly filtro = signal<TipoPlaza>('todas');
  readonly demostracion = signal(false);
  readonly estado = signal<EstadoConsulta>('pendiente');

  readonly plantas = [-1, -2, -3];

  readonly filtros: { valor: TipoPlaza; nombre: string }[] = [
    { valor: 'todas', nombre: 'Todas las plazas' },
    { valor: 'normal', nombre: 'Normal' },
    { valor: 'movilidad', nombre: 'Movilidad reducida' },
    { valor: 'cargador', nombre: 'Con cargador' },
  ];

  readonly plazasDemo = [
    { planta: -1, normal: 24, movilidad: 3, cargador: 4 },
    { planta: -2, normal: 18, movilidad: 2, cargador: 2 },
    { planta: -3, normal: 12, movilidad: 1, cargador: 0 },
  ];

  cambiarDemostracion(): void {
    this.demostracion.set(!this.demostracion());

    if (this.demostracion()) {
      this.estado.set('listo');
    } else {
      this.estado.set('pendiente');
    }
  }

  plazasLibres(planta: number): number {
    const datos = this.plazasDemo.find((datos) => datos.planta === planta);

    if (!datos) {
      return 0;
    }

    const tipo = this.filtro();

    if (tipo === 'todas') {
      return datos.normal + datos.movilidad + datos.cargador;
    }

    return datos[tipo];
  }
}
