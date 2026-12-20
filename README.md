# CAIMI · Costos hospitalarios

[Entrar al BI de costos](https://casz56.github.io/CAIMI_Costos/) · [Volver al tablero gerencial](https://casz56.github.io/CAIMI_Fase_II_1048/?v=5#costos)

Aplicativo especializado de la Fase II. El registro de referencia corresponde a los agregados de costos de la versión 4, desde enero de 2024 hasta septiembre de 2026. Permite analizar períodos, sedes, centros, componentes y cuentas, así como ensayar distribuciones y costear prestaciones.

## Trabajo con datos propios

1. En **Cargar archivos**, descarga una plantilla de Excel o CSV. También puedes seleccionar uno o varios libros mensuales de Índigo, XLSX, XLS, CSV, TXT o TSV. Extrae los archivos comprimidos antes de cargarlos.
2. Revisa las columnas, los meses e importes y las incidencias. Selecciona las hojas y elige entre reemplazar toda la base, agregar meses nuevos o sustituir meses completos. La actualización de un mes reemplaza todos sus registros.
3. En **Control de datos**, revisa totales y cobertura. En **Costos unitarios**, la producción debe corresponder al mismo período, centro, sede y servicio. Registra la cantidad una sola vez por grupo.
4. Usa **Exportar** para obtener los datos filtrados. En **Control de datos** puedes descargar toda la base para retomarla después. Para reimportar el libro exportado elige solo la hoja Registro.
5. **Distribución** y **Costeo de servicios** son ejercicios de planeación. Las tarifas de ejemplo y sus resultados requieren contraste con los acuerdos y la capacidad real. No modifican los datos históricos.

## Privacidad y funcionamiento

Los archivos se procesan en la memoria del navegador. Las cargas y los escenarios se pierden al recargar o cerrar. Evita incluir datos personales, bancarios o clínicos. Custodia los archivos que descargues y no los adjuntes al repositorio.

Para uso sin conexión, extrae la carpeta completa y abre index.html. La navegación entre aplicativos requiere conexión. La lectura de hojas de cálculo usa SheetJS CE 0.20.3 y la interfaz usa iconos Lucide. Las licencias se incluyen en la distribución.
