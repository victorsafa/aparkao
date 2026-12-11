# Revisión de entrega de DWEC

Revisión del 10 de diciembre de 2026. **Simulado** indica una prueba de Angular con datos o respuestas HTTP controladas. **Real** indica una petición al servidor local o la ejecución de un navegador instalado. La lectura del código confirma el uso de una operación aunque su ejecución autenticada con la base de datos siga pendiente.

| Requisito | Archivo que lo demuestra | Cómo comprobarlo | Estado |
|---|---|---|---|
| Interfaces y encapsulación | [Plaza](../src/app/models/plaza.ts), [Ticket](../src/app/models/ticket.ts), [Perfil](../src/app/models/perfil.ts) | Seguir un DTO desde el servicio hasta una plantilla. Perfil guarda sus destinos en una propiedad privada y los ofrece mediante un método con retorno de solo lectura. | Revisado y compilado |
| Herencia y polimorfismo | [Perfiles](../src/app/models/perfil.ts), [sesión](../src/app/services/auth.service.ts), [menú](../src/app/pages/inicio/inicio.component.html) | Comparar los enlaces con cada rol. AuthService llama a accesos() sobre el perfil de la sesión. PerfilAdministrador sobrescribe el método y conserva los destinos del operador con super. | Menús de los tres roles probados con sesión simulada |
| Comunicación entre componentes | [Paginación](../src/app/components/paginacion.component.ts), [error de consulta](../src/app/components/error-consulta.component.ts), [Mis tickets](../src/app/pages/mis-tickets/mis-tickets.component.html), [listado del cajero](../src/app/pages/cajero/listado-tickets.component.html) | Ambos padres pasan datos mediante input(). Siguiente emite el índice y Reintentar emite un evento. Cada padre ejecuta la consulta correspondiente. | Compilado y probado al paginar y reintentar en Mis tickets |
| Funciones propias reutilizadas y TSDoc | [mensajeError](../src/app/services/error-api.ts), [altas](../src/app/pages/administracion/administracion.component.ts), [guard](../src/app/guards/acceso.guards.ts) | Seguir mensajeError desde dos pantallas y enviar desde las tres altas. Leer el comentario junto a cada función y comprobar sus llamadas. | Revisado y probado con HTTP simulado |
| Inserción en un array | [PerfilAdministrador.accesos](../src/app/models/perfil.ts) | El método construye una lista con los destinos heredados y añade Administración e Informes. Al volver como operador se conservan solo sus tres enlaces. | Menú simulado |
| Búsqueda, ordenación y eliminación | [Cajero](../src/app/pages/cajero/cajero.component.ts), [prueba del catálogo](../src/app/pages/cajero/cajero.component.spec.ts) | Recibir promociones desordenadas, buscar por id y aplicar una. Se ordena una copia por nombre y se elimina de la selección local únicamente la promoción confirmada. | HTTP simulado |
| Filtrado y agrupación por planta | [Inicio](../src/app/pages/inicio/inicio.component.ts), [prueba de las tarjetas](../src/app/pages/inicio/inicio.component.spec.ts) | La portada cuenta, para cada planta, las plazas recibidas que coinciden con ella. Con dos plazas en −2 y una en −1, las tarjetas muestran 1, 2 y 0. | Uso previo conservado y prueba con datos simulados |
| Refresco del cajero y limpieza | [Cajero](../src/app/pages/cajero/cajero.component.ts), [pruebas](../src/app/pages/cajero/cajero.component.spec.ts) | Avanzar el reloj 15 segundos, dejar una lectura pendiente, cambiar matrícula, provocar un 503 y salir. Verificar cancelación, marca de desactualizado y bloqueo del cobro hasta recuperar una lectura. | Reloj y HTTP simulados |
| Validación y estados de pantalla | [Registro](../src/app/pages/registro/registro.component.ts), [Entrada](../src/app/pages/entrada/entrada.component.ts), [Administración](../src/app/pages/administracion/administracion.component.ts), [Informes](../src/app/pages/informes/informes.component.html) | Probar matrícula y fechas inválidas, envío duplicado, conflicto, éxito, informe vacío y fallo con reintento. Los formularios y los informes tienen pruebas que accionan la pantalla. | Simulado |
| Sesión, roles, 401 y 403 | [Rutas](../src/app/app.routes.ts), [interceptor](../src/app/interceptors/auth.interceptor.ts), [pruebas de acceso](../src/app/pages/administracion/administracion-informes.spec.ts) | Abrir por URL sin sesión y con un rol insuficiente. Comprobar cierre, caducidad y cancelación de peticiones. | Roles y caducidad simulados. Acceso anónimo a Administración comprobado en ambos navegadores |
| Contrato HTTP disponible | [Servicios](../src/app/services), [pantallas](../src/app/pages) | Contrastar cada fila de la tabla inferior con el método llamado por la pantalla y el mapping de Spring. | 16 operaciones de negocio enlazadas; 2 adicionales de autenticación |
| Código opcional de cine en el pago | [Método pagar](../src/app/services/ticket.service.ts) y PagarTicketDTO.java del backend | Comparar el cuerpo del POST con el DTO. Solo admite matricula. | **Pendiente en el backend** |
| Arranque, defensa y comprobación manual | [README](../README.md), [guion](guion-video.md), [plan de pruebas](pruebas-manuales.md) | Preparar el entorno de prueba, seguir el recorrido por roles y anotar resultados por navegador. | Documentado. Recorrido autenticado y grabación pendientes |

## Operaciones enlazadas a pantallas

Se contó cada combinación de método y ruta declarada en los controladores de plazas (4), tarifas (2), tickets (6), promociones (1), abonados (1) e informes (2). Todas las rutas de la tabla llevan el prefijo `/api/v1`.

| Método y ruta | Pantalla que llama al servicio |
|---|---|
| GET /plazas/disponibilidad | Inicio |
| GET /plazas | Mapa de plazas |
| POST /plazas | Administración |
| PATCH /plazas/{id}/estado | Mapa de plazas |
| GET /tarifas/vigente | Inicio y Administración |
| POST /tarifas | Administración |
| POST /tickets/entrada | Entrada de vehículos |
| GET /tickets | Mis tickets y Cajero |
| GET /tickets/{id} | Mis tickets y Cajero |
| GET /tickets/{matricula}/importe | Cajero |
| POST /tickets/{id}/descuentos | Cajero |
| POST /tickets/pagar | Cajero |
| GET /promociones | Cajero |
| POST /abonados | Administración |
| GET /informes/recaudacion | Informes |
| GET /informes/ocupacion | Informes |

Registro e Inicio de sesión consumen además POST /auth/registro y POST /auth/login.

## Evidencia de ejecución

- Compilación de producción con `npm run build` y suite completa con `npm test -- --watch=false`. Pasaron 61 pruebas en 8 ficheros.
- API local en 8080. GET de tarifa vigente devolvió 200. GET de ocupación sin sesión devolvió 401. El preflight OPTIONS para PATCH devolvió 200 y autorizó el origen localhost:4200 y las cabeceras solicitadas.
- Chrome 155 y Firefox 157 en modo headless, con perfiles aislados. En la portada renderizaron tres tarjetas de planta y los datos de tarifa. Al abrir Administración sin sesión mostraron el aviso de inicio de sesión requerido.
- Quedan pendientes la revisión visual interactiva y los flujos autenticados contra una base de pruebas. Las escrituras de esta revisión se comprobaron con HTTP simulado.
