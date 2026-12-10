# Aparkao · Cliente web del parking

Proyecto de DWEC de 2.º DAW. Angular muestra la disponibilidad pública y permite trabajar como abonado, operador o administrador. Spring Boot asigna las plazas, valida los permisos y calcula el importe definitivo de las estancias.

## Arranque local

1. **Backend.** Se necesita JDK 25, PostgreSQL y el esquema de Aparkao ya preparado. Spring usa `ddl-auto=validate`. Comprueba en la configuración local la conexión a la base y el esquema `parkingapp`. Para la demostración hacen falta cuentas de prueba de los roles correspondientes, una tarifa aplicable y plazas libres. El registro público crea cuentas ABONADO.
2. Configura en el entorno del proceso `PARKINGAPP_JWT_SECRETO` con el valor privado de la instalación, en Base64 y de al menos 32 bytes una vez decodificado. Las propiedades de conexión se pueden suministrar con `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME` y `SPRING_DATASOURCE_PASSWORD`.
3. Desde el repositorio del backend, ejecuta el wrapper de Maven. La configuración actual escucha en el puerto 8080.

   ```bash
   cd /home/daw/IdeaProjects/parkingapp
   ./mvnw spring-boot:run
   ```

4. **Frontend.** Se ha compilado con Node 24.21.0 y npm 11.19.0. En otra terminal, instala las versiones del fichero de bloqueo y arranca Angular.

   ```bash
   cd /home/daw/proyectos/aparkao-frontend
   npm ci
   npm start
   ```

5. Abre `http://localhost:4200`. La portada muestra cuántas plazas libres devuelve la API por planta y la tarifa vigente.

## URL de la API y CORS

Los servicios y el interceptor comparten `API_URL`, actualmente `http://localhost:8080/api/v1`. Para usar otro servidor, ajusta esa constante, conserva el prefijo de la API y vuelve a compilar el cliente. [Configuración del cliente](src/app/services/api.ts)

En el backend, `ConfiguracionSeguridad.configuracionCors()` permite el origen exacto `http://localhost:4200` para `/api/**`, los métodos GET, POST, PATCH y OPTIONS, y las cabeceras Authorization y Content-Type. Un cambio de dominio, protocolo o puerto del **frontend** requiere autorizar ese origen en el despliegue del backend. La petición OPTIONS de preflight permite distinguir un problema de CORS de una denegación de rol.

## Pantallas y roles

| Acceso | Pantallas y operaciones |
|---|---|
| Público | Inicio, disponibilidad por tipo y planta, tarifa vigente, registro e inicio de sesión. |
| ABONADO | Mis tickets, con listado paginado y detalle de los tickets vinculados a su usuario. |
| OPERADOR | Entrada de vehículos, mapa con filtros y bloqueo/desbloqueo, cajero con consulta, promociones y cobro. |
| ADMIN | Las pantallas del operador, altas de plazas, tarifas y abonados, e informes de recaudación y ocupación. |

La cuenta con rol ABONADO da acceso a Mis tickets. La exención de pago depende de la matrícula y de las fechas del abono. Administración puede vincular el abono a una cuenta existente mediante su identificador.

El cajero consulta el importe cada 15 segundos. El operador confirma la matrícula y la última estimación antes del pago. El recibo muestra la respuesta del servidor. La recaudación se agrupa por día de salida de tickets pagados. La ocupación muestra por planta las plazas ocupadas y la estancia media de tickets activos, en minutos.

## Alcance del backend

- **Código de cine pendiente.** El DTO de pago solo acepta la matrícula. El catálogo incluye promociones de tipo CINE que se aplican por ID. El canje de un código de CineTown y la bonificación externa de FitZone siguen pendientes.
- El GET de importe devuelve `idTicket`, `matricula` e `importe`. Los datos de duración y descuento registrados se pueden ver en el detalle o en el recibo.
- Una promoción se vincula a un único ticket. El catálogo lista promociones activas y omite su asociación, así que el servidor puede rechazar una que ya se utilizó. El límite por ticket es de 180 minutos.
- La entrada exige tipo de plaza. Ante un conflicto de asignación concurrente el servicio puede devolver error. Los listados paginados ofrecen los filtros del controlador y carecen de un parámetro de ordenación libre.
- La administración dispone de altas y de la consulta de tarifa vigente. La API carece de buscador de usuarios, listado de abonados, historial completo de tarifas y edición o borrado general de estas entidades.

## Comprobación y entrega

```bash
npm run build
npm test -- --watch=false
```

Las pruebas Angular se ejecutan con Vitest y DOM simulado. Las pruebas de los flujos HTTP usan respuestas controladas, incluidas las escrituras. La matriz documenta también las comprobaciones realizadas sobre la API local y el alcance de las pruebas en navegadores.

- [Revisión por requisito y cobertura de endpoints](docs/revision-entrega.md)
- [Guion para el vídeo](docs/guion-video.md)
- [Pruebas manuales en Chrome y Firefox](docs/pruebas-manuales.md)
