# Plan manual para Chrome y Firefox

Usa una base desechable y anota navegador, versión, fecha, resultado observado y ticket de prueba. Repite el recorrido en un perfil limpio de cada navegador, con una matrícula distinta para cada ejecución. El arranque y las cuentas necesarias se describen en el [README](../README.md).

## Estado de esta revisión

| Escenario | Chrome 155 | Firefox 157 |
|---|---|---|
| Portada con tres tarjetas de planta y tarifa cargada desde la API local | Comprobado en headless | Comprobado en headless |
| Abrir /administracion sin sesión y recibir el aviso para iniciar sesión | Comprobado en headless | Comprobado en headless |
| Interacción manual, teclado, legibilidad, filtros y pantalla estrecha | Pendiente | Pendiente |
| Login con cuentas reales de prueba, menús y permisos de los tres roles | Pendiente | Pendiente |
| Entrada, consulta, promoción, cobro y liberación de la misma plaza | Pendiente | Pendiente |
| Altas, informes y aislamiento de tickets entre usuarios | Pendiente | Pendiente |
| Pérdida de conexión, reintento, cierre y caducidad durante una consulta | Pendiente | Pendiente |

Las dos primeras filas corresponden a comprobaciones automatizadas en los navegadores instalados. Las pruebas unitarias con DOM y respuestas simuladas se detallan en la [matriz de revisión](revision-entrega.md).

## Preparación

1. Abre `http://localhost:4200`. En Chrome usa **DevTools → Network**. En Firefox usa **Herramientas del navegador → Red**. Filtra por `/api/v1/` y observa método, ruta y estado HTTP. Evita guardar cabeceras privadas.
2. Cambia el filtro de disponibilidad y comprueba que las tarjetas reflejan la última selección. Prueba el menú, los formularios y los mensajes con teclado y una ventana estrecha.
3. Prepara una cuenta por rol, una tarifa aplicable y una plaza libre del tipo elegido. Para comprobar propiedad, prepara dos usuarios abonados con abonos vinculados y tickets distintos.

## Entrada → consulta → pago → plaza libre

1. Entra como OPERADOR. En **Entrada de vehículos** registra una matrícula de prueba y su tipo. Anota el número de ticket, la planta y la plaza asignada. Comprueba en **Mapa de plazas** que esa plaza figura como OCUPADA.
2. Abre **Cajero**, consulta la matrícula y anota el importe y la hora. Espera al menos 15 segundos. En Red debe aparecer otro GET de importe. El importe puede permanecer igual. Comprueba que cambia la hora y que el ticket sigue ACTIVO.
3. Si dispones de otra estancia de prueba abierta, cambia la selección. Los siguientes refrescos deben corresponder a la nueva matrícula. Regresa a la primera. Si hay una promoción de prueba aplicable, selecciónala y pulsa una vez. Espera la confirmación y un nuevo GET del importe.
4. Pulsa **Cobrar estancia** y cancela. Verifica que no se envió el POST. Vuelve a pulsar, comprueba la matrícula y el importe consultado, y confirma una vez. Espera el recibo con el importe definitivo y el listado actualizado. El ticket debe figurar PAGADO; una nueva consulta por matrícula debe indicar ausencia de estancia abierta.
5. Comprueba en el mapa que **la misma planta y la misma plaza** están LIBRES. Observa en Red que el cajero dejó de refrescar tras el pago. Si vas a repetir en el otro navegador, registra una entrada de prueba nueva.

## Permisos, administración y resultados

1. Sin sesión, pega directamente las URL de Cajero e Informes. Deben llevar a Inicio de sesión. Como ABONADO, abre un ticket propio y prueba la URL de Administración. Debe mostrar Acceso denegado. Entra con el segundo abonado y comprueba que el listado solo devuelve los tickets vinculados a su usuario.
2. Como OPERADOR, comprueba los enlaces Entrada, Mapa y Cajero. Pega `/informes` y verifica la denegación. Como ADMIN, comprueba que aparecen también Administración e Informes.
3. En Administración intenta una plaza con número cero y un abono con fecha final anterior a la inicial. Los formularios deben impedir el envío. En la base desechable prueba un alta válida, una tarifa de aplicación futura y un abono con ID de usuario existente. Verifica el resultado devuelto y la tarifa vigente del día.
4. En Informes consulta un intervalo local que incluya el pago de prueba. Compara fecha de salida e importe con el recibo, teniendo en cuenta otros pagos del mismo día. Prueba un intervalo sin pagos y otro invertido. Verifica que la ocupación muestra planta, ocupadas y estancia media en minutos.

## Recuperación y limpieza

1. Con un importe ya visible, desconecta la red del navegador o bloquea temporalmente la URL del GET de importe mediante sus herramientas. Espera un refresco. La última lectura debe quedar marcada como desactualizada y el cobro debe estar deshabilitado. Restablece la red y espera una lectura correcta.
2. Bloquea una consulta de informes, solicita el informe y comprueba que aparece el error. Desbloquéala y pulsa **Reintentar**. La recaudación debe usar el mismo intervalo. Un error debe distinguirse de un informe vacío y de un total legítimo de cero.
3. Con una consulta de cajero activa, navega a Inicio o pulsa **Cerrar sesión**. Espera más de 15 segundos y comprueba que cesan los GET. Para probar caducidad, deja vencer una sesión del entorno de pruebas con el cajero abierto y verifica el retorno a Inicio de sesión.
4. Registra el resultado individual de cada escenario. Un caso sin cuenta, promoción o dato de prueba disponible permanece pendiente.
