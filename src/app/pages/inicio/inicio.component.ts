import { RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { Component, DestroyRef, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, of, Subject, switchMap } from 'rxjs';
import { Plaza, TipoPlaza } from '../../models/plaza';
import { Tarifa } from '../../models/tarifa';
import { PlazaService } from '../../services/plaza.service';
import { TarifaService } from '../../services/tarifa.service';

type EstadoConsulta = 'cargando' | 'error' | 'listo';

@Component({
  selector: 'app-inicio',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './inicio.component.html',
  styleUrl: './inicio.component.css',
})
export class InicioComponent implements OnInit {
  readonly filtro = signal<TipoPlaza | null>(null);
  readonly estado = signal<EstadoConsulta>('cargando');
  private readonly solicitudesDisponibilidad = new Subject<TipoPlaza | null>();
  private readonly plazas = signal<Plaza[]>([]);

  readonly plantas = [-1, -2, -3];

  readonly filtros: { valor: TipoPlaza | null; nombre: string }[] = [
    { valor: null, nombre: 'Todas las plazas' },
    { valor: 'NORMAL', nombre: 'Normal' },
    { valor: 'MOVILIDAD_REDUCIDA', nombre: 'Movilidad reducida' },
    { valor: 'ELECTRICA', nombre: 'Con cargador' },
  ];

  readonly tarifa = signal<Tarifa | null>(null);
  readonly cargandoTarifa = signal(true);
  readonly errorTarifa = signal('');

  constructor(
    readonly auth: AuthService,
    private tarifaService: TarifaService,
    private plazaService: PlazaService,
    private destroyRef: DestroyRef,
  ) {}

  ngOnInit(): void {
    this.solicitudesDisponibilidad
      .pipe(
        switchMap((tipo) =>
          this.plazaService.consultarDisponibilidad(tipo).pipe(catchError(() => of(null))),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((plazas) => {
        if (plazas === null) {
          this.estado.set('error');
          return;
        }

        this.plazas.set(plazas);
        this.estado.set('listo');
      });

    this.consultarDisponibilidad();
    this.consultarTarifa();
  }

  seleccionarFiltro(tipo: TipoPlaza | null): void {
    this.filtro.set(tipo);
    this.consultarDisponibilidad();
  }

  consultarDisponibilidad(): void {
    this.estado.set('cargando');
    this.solicitudesDisponibilidad.next(this.filtro());
  }

  /** Cuenta las plazas de una planta dentro de la disponibilidad recibida. */
  plazasLibres(planta: number): number {
    return this.plazas().filter((plaza) => plaza.planta === planta).length;
  }

  consultarTarifa(): void {
    this.cargandoTarifa.set(true);
    this.errorTarifa.set('');

    this.tarifaService.obtenerTarifaVigente().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (datos) => {
        this.tarifa.set(datos);
        this.cargandoTarifa.set(false);
      },
      error: () => {
        this.errorTarifa.set('No se ha podido consultar la tarifa.');
        this.cargandoTarifa.set(false);
      },
    });
  }
}
