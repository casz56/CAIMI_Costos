# BI de costos de la E.S.E. Carmen Emilia Ospina · 2.3

[Costeo por protocolo](https://casz56.github.io/CAIMI_Costos/?v=2.3#protocolos) · [Facturas e inductores](https://casz56.github.io/CAIMI_Costos/?v=2.3#inductores) · [Historial de escenarios](https://casz56.github.io/CAIMI_Costos/?v=2.3#historial) · [Manual de la Oficina de Costos](guia-costos.pdf)

Los simuladores conservan versiones en el navegador. Use el respaldo JSON para trasladar cálculos entre perfiles. La base de movimientos tiene su propio respaldo. Las referencias por CUPS son escenarios sujetos a validación. El usuario debe confirmar el centro receptor, la vigencia, el origen del saldo y los costos de apoyo previamente asignados. Los PDF y libros de Excel registran el resultado del escenario al momento de exportar. La versión 2.0 genera PDF con jsPDF y AutoTable incluidos bajo licencia MIT.

[Portafolio institucional 2026](https://casz56.github.io/CAIMI_Costos/?v=2.3#institucional) · Consulta las 14 sedes, los 186 estudios de laboratorio e imágenes, los ámbitos de atención y las solicitudes por área. La proyección de costos requiere confirmar turnos disponibles y pago adicional por EPS.

[Entrar al BI de costos](https://casz56.github.io/CAIMI_Costos/?v=2.3#bi) · [Ventas y resultados](https://casz56.github.io/CAIMI_Costos/?v=2.3#resultados) · [Control de datos](https://casz56.github.io/CAIMI_Costos/?v=2.3#control) · [Tablero gerencial](https://casz56.github.io/CAIMI_Fase_II_1048/?v=16#direccion)

El alcance predeterminado es **Toda la E.S.E.** Abarca las 14 sedes, los demás centros operativos, las áreas administrativas y los ámbitos extramurales registrados. El filtro **Red de 14 sedes** limita el cálculo a los centros operativos de dichas sedes. **Siete sedes principales** toma solo el grupo de comparación. El CAIMI es una de las sedes de la institución.

La serie de referencia incluye 33 meses de costos agregados de la Fase II, desde enero de 2024 hasta septiembre de 2026. Se puede analizar por período, sede, centro, componente y cuenta. Las cargas confirmadas se recuperan al volver a abrir el sitio en el mismo equipo y perfil del navegador.

## Venta por evento

[Propuesta de servicios del CAIMI](https://casz56.github.io/CAIMI_Costos/?v=2.3#evento). El escenario de referencia comprende diez estudios adicionales de abdomen total y diez de vías urinarias en un mes. Los costos y precios por código se consultan localmente con la Proyección 2027. La hoja PORTAFOLIO POR SEDES contiene costo en J, precio de venta sugerido en K y modalidad institucional en S. La cifra por evento requiere validar alcance, demanda, agenda y acuerdo con el pagador.

## Ventas y resultados

Consulta los períodos y fuentes disponibles en [Ventas y resultados](https://casz56.github.io/CAIMI_Costos/?v=2.3#resultados). Los costos se agregan por mes y ámbito sobre la base activa, sin tomar filtros de otras vistas. Las cargas de costos confirmadas sustituyen o agregan períodos completos según la opción elegida. Los escenarios del simulador quedan fuera de estos totales.

En **Cargar ventas reconocidas**, descarga la plantilla y prepara tres columnas en ese orden. Usa **Mes** en formato AAAA-MM, **Sede** según el listado de la base activa y **Ventas netas reconocidas COP** sin separadores de miles, con hasta dos decimales. Usa un único importe mensual validado por sede. Un cero explícito es válido, un dato omitido sigue ausente y los ajustes pueden ser negativos. Excluye datos individuales, facturación bruta, recaudos y acumulados. No distribuyas cápita sin soporte institucional.

Revisa la vista previa. Si ya existe un importe distinto para el mismo mes y sede, debes autorizar el reemplazo. Las filas idénticas no se duplican. Los demás meses y sedes se conservan. Los datos de ventas se guardan por separado en el navegador. Mantén una copia de ventas en CSV además del respaldo de costos. Puedes volver a importar esa copia, revertir el último guardado de ventas o borrar los registros de ventas con confirmación.

## Costeo de servicios

[Costear un servicio](https://casz56.github.io/CAIMI_Costos/?v=2.3#costeo). El asistente consulta la base activa completa, con controles propios de sede, mes, centro y servicio. Si una carga contiene producción, escoge inicialmente el último grupo con unidades. En la serie de referencia muestra como punto de partida Imagenología del CAIMI, una sede de la red. Los demás centros están disponibles en el selector.

- **Costo del mes** suma en centavos los componentes del mismo grupo. Divide el costo registrado por la producción informada. Si falta producción, introduce el volumen validado de unidades homogéneas. Para un CUPS sin costo desagregado, especifica la participación sustentada en el costo del centro y el volumen. Las referencias RIPS de la sede CAIMI son conteos agregados AC o AP de 2025 y 2026 al corte con diez o más registros. No representan una conciliación con el centro. Todas las estimaciones son anteriores al reparto secundario.
- **Referencia 2027** consulta opcionalmente la hoja PORTAFOLIO POR SEDES de la Proyección 2027. Busca la sede y el CUPS. Solo se conserva en memoria de esta página las referencias de costo y precio sugerido, sin tarifas ni información de pagadores. El catálogo desaparece al recargar. Los importes vacíos o en cero quedan pendientes.
- **Simulador avanzado** permite modelar productividad, insumos, contratación y sensibilidad. Los ejemplos de recursos son supuestos ilustrativos. En modalidad por evento se requiere ingresar el precio.

En el costeo, las ediciones manuales y escenarios son temporales. Solo las cargas confirmadas en la base de costos modifican el registro mensual persistente. El cálculo por unidad no sustituye la validación de costos ni el P&G institucional.

## Cobertura de costos de 2027

[Consultar la propuesta comercial](https://casz56.github.io/CAIMI_Costos/?v=2.3#cobertura). El frente G14 reúne 2.154 combinaciones de sede y código CUPS en 14 sedes. El módulo permite filtrar por sede, servicio, modalidad, referencias pendientes y preselección del CAIMI. Las descargas contienen conteos agregados y quedan separadas de la base contable. La ficha metodológica explica el tratamiento de duplicados, las referencias sin costo positivo y el cruce por código de servicio.

La URL de GitHub Pages se conserva para mantener la continuidad de las cargas de las versiones anteriores. En el mismo origen y perfil del navegador se recuperan los meses ya guardados. Los CSV de costos anteriores mantienen su compatibilidad.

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

Los campos analíticos se guardan en IndexedDB del navegador. Los archivos originales y sus nombres no se archivan. El aplicativo no sube las cargas a GitHub, al tablero gerencial ni a un servidor de sincronización. Los cambios solo se comparten trasladando una copia. La copia completa CSV permite trasladar los movimientos de costos a otro perfil.

Utiliza únicamente información agregada autorizada, sin datos personales, clínicos, bancarios o reservados. Usa un perfil de confianza. El aplicativo no cifra el almacenamiento local. Otras páginas del mismo origen web podrían acceder a él. El navegador puede eliminar datos locales por falta de espacio, al borrar los datos del sitio o al cerrar una sesión privada.

En **Costos unitarios**, registra la producción una sola vez por mes, sede, centro y servicio. **Distribución** y **Costeo de servicios** son ejercicios de planeación. Los escenarios son temporales y no modifican el histórico.

Para uso sin conexión, extrae el paquete completo y abre index.html. La disponibilidad del almacenamiento depende del navegador y de la ruta local. Esa base es independiente de la web. La lectura de hojas de cálculo usa SheetJS CE 0.20.3 y la interfaz utiliza iconos Lucide. Las licencias acompañan la distribución.


[Rutas de atención y modelo de cohortes](https://casz56.github.io/CAIMI_Costos/?v=2.3#red2027) · Demanda de las 14 sedes, agenda a 90 días, sensibilidad y negociación.


[Remisiones y talento humano](https://casz56.github.io/CAIMI_Costos/?v=2.3#referencia) · [Informe de referencia](referencia.pdf) · [Anexo de conciliación](referencia.xlsx)


[Paquetes 2027](https://casz56.github.io/CAIMI_Costos/?v=2.3#paquetes) · [Fichas](paquetes.pdf) · [Modelo editable](paquetes.xlsx). Los costos quirúrgicos estiman la compra por componentes con precios de referencia de 2026 y un descuento histórico de Neiva. Requieren cotización del prestador habilitado. Los supuestos del simulador no cambian los registros de Índigo.
