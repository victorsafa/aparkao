import { Routes } from '@angular/router';
import { InicioComponent } from './pages/inicio/inicio.component';
import { LoginComponent } from './pages/login/login.component';
import { RegistroComponent } from './pages/registro/registro.component';
import { requiereRol, requiereSesion } from './guards/acceso.guards';
import { MisTicketsComponent } from './pages/mis-tickets/mis-tickets.component';
import { SinPermisoComponent } from './pages/sin-permiso.component';
import { EntradaComponent } from './pages/entrada/entrada.component';
import { MapaPlazasComponent } from './pages/mapa-plazas/mapa-plazas.component';

import { CajeroComponent } from './pages/cajero/cajero.component';

import { AdministracionComponent } from './pages/administracion/administracion.component';
import { InformesComponent } from './pages/informes/informes.component';

export const routes: Routes = [
  { path: '', component: InicioComponent },
  {
    path: 'mis-tickets',
    component: MisTicketsComponent,
    canActivate: [requiereSesion, requiereRol('ABONADO')],
    data: { protegida: true },
    title: 'Mis tickets · Aparkao',
  },
  {
    path: 'entrada',
    component: EntradaComponent,
    canActivate: [requiereSesion, requiereRol('OPERADOR', 'ADMIN')],
    data: { protegida: true },
    title: 'Entrada de vehículos · Aparkao',
  },
  {
    path: 'mapa-plazas',
    component: MapaPlazasComponent,
    canActivate: [requiereSesion, requiereRol('OPERADOR', 'ADMIN')],
    data: { protegida: true },
    title: 'Mapa de plazas · Aparkao',
  },
  {
    path: 'cajero',
    component: CajeroComponent,
    canActivate: [requiereSesion, requiereRol('OPERADOR', 'ADMIN')],
    data: { protegida: true },
    title: 'Cajero · Aparkao',
  },
  {
    path: 'administracion',
    component: AdministracionComponent,
    canActivate: [requiereSesion, requiereRol('ADMIN')],
    data: { protegida: true },
    title: 'Administración · Aparkao',
  },
  {
    path: 'informes',
    component: InformesComponent,
    canActivate: [requiereSesion, requiereRol('ADMIN')],
    data: { protegida: true },
    title: 'Informes · Aparkao',
  },
  { path: 'sin-permiso', component: SinPermisoComponent, title: 'Acceso denegado · Aparkao' },
  { path: 'login', component: LoginComponent, title: 'Iniciar sesión · Aparkao' },
  { path: 'registro', component: RegistroComponent, title: 'Registrarse · Aparkao' },
];
