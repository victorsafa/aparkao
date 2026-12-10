import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  imports: [RouterLink],
  template: `<main>
    <h1>Acceso denegado</h1>
    <p role="alert">No tienes permiso para esta consulta.</p>
    <a routerLink="/">Volver a Inicio</a>
  </main>`,
  styleUrl: './auth-form.css',
})
export class SinPermisoComponent {}
