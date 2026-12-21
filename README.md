# CAIMI · Costos hospitalarios 1.2

[Entrar al BI de costos](https://casz56.github.io/CAIMI_Costos/?v=1.2#bi) · [Control de datos](https://casz56.github.io/CAIMI_Costos/?v=1.2#control) · [Tablero gerencial](https://casz56.github.io/CAIMI_Fase_II_1048/?v=6#costos)

La serie de referencia incluye 33 meses de costos agregados de la Fase II, desde enero de 2024 hasta septiembre de 2026. Se puede analizar por período, sede, centro, componente y cuenta. Las cargas confirmadas se recuperan al volver a abrir el sitio en el mismo equipo y perfil del navegador.

## Cobertura de costos de 2027

[Consultar la propuesta comercial](https://casz56.github.io/CAIMI_Costos/?v=1.2#cobertura). El frente G14 reúne 2.154 combinaciones de sede y código CUPS en 14 sedes. El módulo permite filtrar por sede, servicio, modalidad, referencias pendientes y preselección del CAIMI. Las descargas contienen conteos agregados y quedan separadas de la base contable. La ficha metodológica explica el tratamiento de duplicados, las referencias sin costo positivo y el cruce por código de servicio.

Esta actualización usa el mismo almacenamiento de la versión 1.1 en el mismo origen y perfil del navegador. No se necesita cargar los meses de nuevo.

## Actualización mensual

1. En **Cargar archivos** selecciona el libro mensual de Índigo o utiliza la plantilla de Excel o CSV. Se admiten XLSX, XLS, CSV, TXT y TSV. Extrae primero los archivos comprimidos.
2. Deja marcada la opción **Agregar meses nuevos**. Si el archivo incluye septiembre y octubre de 2026 y la base ya llega a septiembre, se incorpora solo octubre. Si todos los meses existen, el aplicativo bloquea la carga.
3. Comprueba hojas, columnas, meses, filas rechazadas e importes antes de confirmar. Usa archivos mensuales completos. Evita mezclar acumulados con movimientos mensuales o incluir dos veces un mismo movimiento en el archivo.
4. Para sustituir un período, elige **Corregir meses** y marca expresamente los meses afectados. Cada selección sustituye **todo el mes**, incluidos los centros que falten en el archivo nuevo. Los demás períodos se conservan.
5. Verifica el calendario y los totales en **Control de datos**. Cada mes abre su vista en el BI. Puedes consultar los últimos 12 cambios y deshacer la última carga o corrección una sola vez. El guardado solo se confirma cuando termina la operación. Si otra pestaña actualiza la base, vuelve a abrirla antes de importar.

## Copias y recuperación

Descarga **Copia completa CSV** tras cada cierre mensual. Incluye los movimientos de toda la base, sin los filtros, el historial ni los escenarios. Conserva también los originales. Para trasladar la base a otro equipo, carga solo esa copia en **Cargar archivos**, elige **Reemplazar toda la base**, compara la cobertura y los totales y confirma ambas casillas. Esta operación retira los períodos ausentes en la copia.

**Restaurar serie ESE** elimina las cargas locales, el historial y la recuperación. No se puede deshacer. Descarga una copia antes de restaurar, cambiar de perfil o borrar los datos del sitio.

## Alcance y privacidad

Los campos analíticos se guardan en IndexedDB del navegador. Los archivos originales y sus nombres no se archivan. El aplicativo no sube las cargas a GitHub, al tablero gerencial ni a un servidor de sincronización. Los cambios solo se comparten trasladando una copia. En una pestaña de la versión anterior, exporta los datos antes de recargarla para poder recuperarlos en esta versión.

Utiliza únicamente información agregada autorizada, sin datos personales, clínicos, bancarios o reservados. Usa un perfil de confianza. El aplicativo no cifra el almacenamiento local. Otras páginas del mismo origen web podrían acceder a él. El navegador puede eliminar datos locales por falta de espacio, al borrar los datos del sitio o al cerrar una sesión privada.

En **Costos unitarios**, registra la producción una sola vez por mes, sede, centro y servicio. **Distribución** y **Costeo de servicios** son ejercicios de planeación. Los escenarios son temporales y no modifican el histórico.

Para uso sin conexión, extrae el paquete completo y abre index.html. La disponibilidad del almacenamiento depende del navegador y de la ruta local. Esa base es independiente de la web. La lectura de hojas de cálculo usa SheetJS CE 0.20.3 y la interfaz utiliza iconos Lucide. Las licencias acompañan la distribución.
