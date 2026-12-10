import { AsyncPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, AsyncPipe],
  templateUrl: './login.component.html',
  styleUrl: '../auth-form.css',
})
export class LoginComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  readonly parametros = inject(ActivatedRoute).queryParamMap;
  readonly registroCorrecto = this.router.currentNavigation()?.extras.info === 'registro-correcto';
  readonly cargando = signal(false);
  readonly error = signal('');
  readonly email = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.email, Validators.maxLength(150)],
  });
  readonly contrasena = new FormControl('', {
    nonNullable: true,
    validators: [
      Validators.required,
      Validators.pattern(/\S/),
      (control) => (new TextEncoder().encode(control.value).length > 72 ? { bytes: true } : null),
    ],
  });
  readonly formulario = new FormGroup({ email: this.email, contrasena: this.contrasena });

  acceder(): void {
    if (this.cargando()) return;
    this.error.set('');
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }

    this.cargando.set(true);
    this.auth
      .iniciarSesion(this.formulario.getRawValue())
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.cargando.set(false)),
      )
      .subscribe({
        next: () => void this.router.navigateByUrl('/'),
        error: (error: unknown) => {
          if (error instanceof HttpErrorResponse && error.status === 401) {
            this.error.set('El correo o la contraseña son incorrectos.');
          } else if (error instanceof HttpErrorResponse && error.status === 0) {
            this.error.set('No se ha podido conectar con el servidor. Vuelve a intentarlo.');
          } else {
            this.error.set('No se ha podido iniciar sesión. Vuelve a intentarlo.');
          }
        },
      });
  }
}
