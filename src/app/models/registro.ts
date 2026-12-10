export interface PeticionRegistro {
  nombre: string;
  email: string;
  contrasena: string;
}

export interface RespuestaRegistro {
  idUsuario: number;
  nombre: string;
  email: string;
  rol: 'ABONADO';
}
