import { Component, input, output } from '@angular/core';

/** Muestra páginas desde 1 y emite al listado el índice desde 0 que espera la API. */
@Component({
  selector: 'app-paginacion',
  template: `
    <nav aria-label="Paginación">
      <button class="button" [disabled]="numero() === 0" (click)="cambiar.emit(numero() - 1)">
        Anterior
      </button>
      <span
        >Página {{ numero() + 1 }}
        @if (numero() < total()) {
          de {{ total() }}
        }
      </span>
      <button
        class="button"
        [disabled]="numero() + 1 >= total()"
        (click)="cambiar.emit(numero() + 1)"
      >
        Siguiente
      </button>
    </nav>
  `,
  styles: [
    'nav { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: .75rem; }',
  ],
})
export class PaginacionComponent {
  readonly numero = input.required<number>();
  readonly total = input.required<number>();
  readonly cambiar = output<number>();
}
