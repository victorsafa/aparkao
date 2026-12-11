# Guion de demostración · unos cinco minutos

Prepara tres cuentas en una base de pruebas, una tarifa vigente, una plaza libre y un ticket que pertenezca al usuario abonado. Para enseñar un descuento prepara una promoción activa sin asociar. Ensaya el recorrido antes de grabar y mantén las credenciales y las cabeceras de autenticación fuera de plano.

| Tiempo | Qué mostrar | Qué explicar |
|---|---|---|
| 0:00–0:30 | Inicio sin sesión. Cambia el filtro de tipo y señala las tarjetas y la tarifa. | Angular solicita las plazas disponibles y agrupa el resultado por planta. La tarifa viene de una segunda consulta. |
| 0:30–1:05 | Entra como ABONADO, abre Mis tickets y el detalle de uno propio. Prueba la URL de Informes y cierra sesión. | La cuenta identifica al usuario. Las fechas y la matrícula del abono determinan su vigencia. El guard protege el acceso directo. |
| 1:05–2:30 | Como OPERADOR registra una entrada, apunta la plaza y consulta la matrícula en el cajero. Espera al cambio de hora de actualización. Aplica una promoción de prueba si está disponible. Confirma el cobro y localiza la plaza en el mapa. | Consultar mantiene abierto el ticket. El GET se repite cada 15 segundos. El POST de pago devuelve el importe definitivo y el backend libera la plaza. Menciona que el canje por código de cine está pendiente. |
| 2:30–3:20 | Como ADMIN abre Administración e Informes. Enseña los campos del alta de abono, la fecha de aplicación de una tarifa y una consulta de recaudación que incluya el pago anterior. | El ID de usuario del abono es opcional. En informes se envían fechas y horas locales. La ocupación refleja las estancias activas. |
| 3:20–4:15 | Abre los archivos de perfiles, sesión y paginación. Sigue el clic en Siguiente desde Mis tickets hasta el servicio. | ADMIN hereda las operaciones de OPERADOR. El menú pide los accesos al perfil actual. El hijo recibe el número de página y emite el índice elegido; el padre efectúa el GET. |
| 4:15–5:00 | Abre el método de refresco, después la prueba del catálogo en el cajero y la matriz de revisión. | Explica cómo se cancela una lectura antigua. Distingue la lista local de promociones de la decisión del servidor. Identifica qué se ejecutó en navegadores y qué se probó con el servidor HTTP simulado. |

Archivos para tener abiertos antes de grabar: [perfil.ts](../src/app/models/perfil.ts), [auth.service.ts](../src/app/services/auth.service.ts), [paginación](../src/app/components/paginacion.component.ts), [plantilla de Mis tickets](../src/app/pages/mis-tickets/mis-tickets.component.html), [cajero](../src/app/pages/cajero/cajero.component.ts) y [prueba del cajero](../src/app/pages/cajero/cajero.component.spec.ts).
