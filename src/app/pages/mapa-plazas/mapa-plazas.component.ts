import { KeyValuePipe } from '@angular/common';
import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import { EstadoPlaza, nombresTipo, PaginaPlazas, Plaza, TipoPlaza } from '../../models/plaza';
import { AuthService } from '../../services/auth.service';
import { mensajeError } from '../../services/error-api';
import { PlazaService } from '../../services/plaza.service';

@Component({
  imports: [KeyValuePipe, ReactiveFormsModule, RouterLink],
  templateUrl: './mapa-plazas.component.html',
  styleUrl: '../operaciones.css',
})
export class MapaPlazasComponent implements OnInit {
  readonly auth = inject(AuthService);
  private readonly plazas = inject(PlazaService);
  private readonly destroyRef = inject(DestroyRef);
  readonly tipos = nombresTipo;
  readonly estados: Record<EstadoPlaza, string> = {
    LIBRE: 'Libre',
    OCUPADA: 'Ocupada',
    BLOQUEADA: 'Bloqueada',
  };
  readonly filtros = new FormGroup({
    planta: new FormControl<number | null>(null),
    tipo: new FormControl<TipoPlaza | null>(null),
    estado: new FormControl<EstadoPlaza | null>(null),
  });
  readonly pagina = signal<PaginaPlazas | null>(null);
  readonly cambiando = signal<number | null>(null);
  readonly errorConsulta = signal('');
  readonly errorCambio = signal('');
  readonly exito = signal('');
  private consulta?: Subscription;
  private numeroPagina = 0;

  ngOnInit(): void {
    this.filtros.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      this.exito.set('');
      this.errorCambio.set('');
      this.cargar(0);
    });
    this.cargar(0);
  }

  cargar(numero = this.numeroPagina): void {
    this.consulta?.unsubscribe();
    this.numeroPagina = numero;
    this.pagina.set(null);
    this.errorConsulta.set('');
    this.consulta = this.plazas
      .listar(this.filtros.getRawValue(), numero)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (pagina) => {
          // Un bloqueo puede sacar la última plaza de la página filtrada.
          const ultima = Math.max(0, pagina.totalPages - 1);
          if (numero > ultima) this.cargar(ultima);
          else this.pagina.set(pagina);
        },
        error: (error) =>
          this.errorConsulta.set(mensajeError(error, 'No se han podido consultar las plazas.')),
      });
  }

  cambiarEstado(plaza: Plaza): void {
    if (this.cambiando() !== null || plaza.estado === 'OCUPADA') return;
    const destino = plaza.estado === 'LIBRE' ? 'BLOQUEADA' : 'LIBRE';
    this.cambiando.set(plaza.idPlaza);
    this.exito.set('');
    this.errorCambio.set('');
    this.plazas
      .cambiarEstado(plaza.idPlaza, destino)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (actualizada) => {
          this.cambiando.set(null);
          const estado = this.estados[actualizada.estado].toLowerCase();
          this.exito.set(
            `Plaza ${actualizada.numero} de la planta ${actualizada.planta} ${estado}.`,
          );
          this.cargar();
        },
        error: (error) => {
          this.cambiando.set(null);
          this.errorCambio.set(
            mensajeError(error, 'No se ha podido cambiar el estado de la plaza.'),
          );
          if (error.status !== 401 && error.status !== 403) this.cargar();
        },
      });
  }
}
