import { Component, input, output } from '@angular/core';

/** Anuncia un fallo de lectura y deja que la pantalla repita su propia consulta. */
@Component({
  selector: 'app-error-consulta',
  template: `
    <p role="alert">{{ mensaje() }}</p>
    <button class="button" (click)="reintentar.emit()">{{ etiqueta() }}</button>
  `,
  styles: ['p { color: #983d35; }'],
})
export class ErrorConsultaComponent {
  readonly mensaje = input.required<string>();
  readonly etiqueta = input('Reintentar');
  readonly reintentar = output<void>();
}
