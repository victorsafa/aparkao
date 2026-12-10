import { DatePipe, KeyValuePipe } from '@angular/common';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { nombresTipo, TipoPlaza } from '../../models/plaza';
import { Ticket } from '../../models/ticket';
import { AuthService } from '../../services/auth.service';
import { mensajeError } from '../../services/error-api';
import { TicketService } from '../../services/ticket.service';

@Component({
  imports: [DatePipe, KeyValuePipe, ReactiveFormsModule, RouterLink],
  templateUrl: './entrada.component.html',
  styleUrl: '../operaciones.css',
})
export class EntradaComponent {
  readonly auth = inject(AuthService);
  private readonly tickets = inject(TicketService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly fb = inject(FormBuilder).nonNullable;
  readonly tipos = nombresTipo;
  readonly formulario = this.fb.group({
    matricula: [
      '',
      [
        Validators.required,
        Validators.pattern(/^[0-9]{4}[BCDFGHJKLMNPRSTVWXYZ]{3}$/i),
        Validators.maxLength(7),
      ],
    ],
    tipo: this.fb.control<TipoPlaza>('NORMAL', Validators.required),
  });
  readonly enviando = signal(false);
  readonly error = signal('');
  readonly ticket = signal<Ticket | null>(null);

  registrar(): void {
    if (this.enviando()) return;
    this.error.set('');
    this.ticket.set(null);
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }

    this.enviando.set(true);
    this.tickets
      .crearEntrada(this.formulario.getRawValue())
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.enviando.set(false)),
      )
      .subscribe({
        next: (ticket) => {
          this.ticket.set(ticket);
          this.formulario.reset();
        },
        error: (error) =>
          this.error.set(mensajeError(error, 'No se ha podido registrar la entrada.')),
      });
  }
}
