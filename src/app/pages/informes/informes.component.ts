import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import { AuthService } from '../../services/auth.service';
import { mensajeError } from '../../services/error-api';
import { InformeService, OcupacionActual, RecaudacionDiaria } from '../../services/informe.service';

@Component({
  imports: [RouterLink],
  templateUrl: './informes.component.html',
  styleUrl: '../operaciones.css',
})
export class InformesComponent implements OnInit {
  readonly auth = inject(AuthService);
  private readonly informes = inject(InformeService);
  private readonly destroyRef = inject(DestroyRef);
  readonly ocupacion = signal<OcupacionActual[] | null>(null);
  readonly errorOcupacion = signal('');
  readonly recaudacion = signal<RecaudacionDiaria[] | null>(null);
  readonly errorRecaudacion = signal('');
  readonly intervalo = signal<{ desde: string; hasta: string } | null>(null);
  private consulta?: Subscription;

  ngOnInit() {
    this.cargarOcupacion();
  }

  cargarOcupacion() {
    if (!this.auth.tokenVigente()) return;
    this.errorOcupacion.set('');
    this.ocupacion.set(null);
    this.informes
      .ocupacion()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (filas) => this.ocupacion.set(filas),
        error: (e) =>
          this.errorOcupacion.set(mensajeError(e, 'No se pudo consultar la ocupación.')),
      });
  }

  /** Sustituye la lectura anterior y conserva el intervalo para reintentar. */
  cargarRecaudacion(desde: string, hasta: string) {
    if (!desde || !hasta || hasta < desde || !this.auth.tokenVigente()) return;
    this.consulta?.unsubscribe();
    this.intervalo.set({ desde, hasta });
    this.recaudacion.set(null);
    this.errorRecaudacion.set('');
    this.consulta = this.informes
      .recaudacion(desde, hasta)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (filas) => this.recaudacion.set(filas),
        error: (e) =>
          this.errorRecaudacion.set(mensajeError(e, 'No se pudo consultar la recaudación.')),
      });
  }
}
