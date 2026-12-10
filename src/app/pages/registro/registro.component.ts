import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-registro',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './registro.component.html',
  styleUrl: '../auth-form.css',
})
export class RegistroComponent {
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  readonly cargando = signal(false);
  readonly error = signal('');
  readonly formulario = this.fb.group(
    {
      nombre: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(100)]],
      email: ['', [Validators.required, Validators.email, Validators.maxLength(150)]],
      contrasena: this.fb.control('', [
        Validators.required,
        Validators.pattern(/\S/),
        Validators.minLength(8),
        Validators.maxLength(72),
        (control) => (new TextEncoder().encode(control.value).length > 72 ? { bytes: true } : null),
      ]),
      confirmacion: ['', Validators.required],
    },
    {
      validators: (grupo) =>
        grupo.value.contrasena === grupo.value.confirmacion ? null : { distintas: true },
    },
  );
  readonly campos = this.formulario.controls;

  registrar(): void {
    if (this.cargando()) return;
    this.error.set('');
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }

    const { nombre, email, contrasena } = this.formulario.getRawValue();
    this.cargando.set(true);
    this.auth
      .registrar({ nombre, email, contrasena })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.cargando.set(false)),
      )
      .subscribe({
        next: () => void this.router.navigateByUrl('/login', { info: 'registro-correcto' }),
        error: (error: HttpErrorResponse) => {
          if (error.status === 409 && error.error?.title === 'Elemento duplicado') {
            this.error.set('Ya existe una cuenta con ese correo electrónico.');
          } else if (error.status === 400) {
            this.error.set('El servidor ha rechazado los datos. Revisa los campos del formulario.');
          } else if (error.status === 0) {
            this.error.set('No se ha podido conectar con el servidor. Vuelve a intentarlo.');
          } else {
            this.error.set('No se ha podido completar el registro. Vuelve a intentarlo.');
          }
        },
      });
  }
}
