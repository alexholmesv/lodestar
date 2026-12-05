# Dependencias y mantenimiento

[English](dependencies.md)

Este inventario cubre la aplicación pública, la extensión de Chrome, la configuración local y la integración continua (CI). La aplicación y la extensión no incluyen paquetes de terceros, JavaScript externo ni fuentes descargadas. El repositorio genera sus propios PDF, archivos Word y borradores de correo. Kotodama y el espacio privado tienen sus propias dependencias y procesos de publicación.

| Dependencia | Uso y mantenimiento |
| --- | --- |
| Navegador | HTML, CSS y JavaScript. El DOM y las API de almacenamiento local, Canvas, Blob y portapapeles permiten gestionar el espacio de trabajo y las exportaciones. Verificar Chrome en macOS y Windows. Documentar las API con compatibilidad más limitada. |
| Chrome Extensions Manifest V3 | Extensión opcional para formularios con los permisos `activeTab` y `scripting`. Revisar las guías de migración de Chrome y comprobar la carga y el autocompletado tras cambios en el navegador. [Documentación de Chrome](https://developer.chrome.com/docs/extensions/develop/migrate/what-is-mv3) |
| Python 3 | Servidor HTTP de la biblioteca estándar para la configuración manual actual. Recomendar una versión con soporte, como Python 3.13, con correcciones de seguridad previstas hasta octubre de 2029. [Ciclo de soporte de Python](https://devguide.python.org/versions/) |
| SQLite mediante Python | El iniciador usa el módulo `sqlite3` de la biblioteca estándar para guardar copias locales con número de revisión. Comprueba que las versiones de Python admitidas lo incluyan y prueba las migraciones antes de cambiar el esquema. |
| Ollama y Qwen3 4B Instruct | IA local opcional. El asistente comprueba la instalación y descarga el modelo mediante Ollama en el mismo ordenador. La aplicación sigue funcionando sin Ollama. Verifica los sistemas admitidos y las condiciones de distribución antes de incluir el entorno o el modelo en el instalador. [Ollama para macOS](https://docs.ollama.com/macos) · [Ollama para Windows](https://docs.ollama.com/windows) |
| Poppler `pdftotext` | Herramienta local opcional para importar CV en PDF con texto seleccionable. Se instala por separado. Revisa las actualizaciones de seguridad y vuelve a comprobar la extracción al actualizarla. Los documentos Word, los archivos de texto y el texto pegado funcionan sin ella. [Poppler](https://poppler.freedesktop.org/) |
| Node.js 24 LTS | Solo para pruebas de desarrollo y CI. Fin de soporte previsto en abril de 2028. La versión anterior, Node 22, pierde soporte en abril de 2027. Verificar Node 24 en GitHub CI antes de aprobar el cambio. [Calendario de Node.js](https://github.com/nodejs/Release#release-schedule) |
| Playwright 1.65.0 | Dependencia exclusiva de pruebas, fijada en el archivo de bloqueo de npm. CI usa su compilación de Chromium sin interfaz para probar la aplicación empaquetada con datos ficticios. Queda fuera del ZIP. Revisa las versiones y la compatibilidad con Node antes de actualizar. El proyecto no publica un periodo de soporte a largo plazo. Si CI no puede descargar Chromium, comprueba los flujos manualmente en Chrome. [Versiones de Playwright](https://github.com/microsoft/playwright/releases) |
| GitHub Actions | Checkout v6.0.2, Setup Node v6.3.0 y Upload Artifact v7.0.2 están fijadas a commits concretos. Dependabot propondrá actualizaciones mensuales cuando la configuración llegue a la rama predeterminada. Revisarlas y ejecutar CI antes de integrarlas. [Versiones de Checkout](https://github.com/actions/checkout/releases) · [Versiones de Setup Node](https://github.com/actions/setup-node/releases) · [Versiones de Upload Artifact](https://github.com/actions/upload-artifact/releases) |
| API de ofertas de Greenhouse | Consulta opcional de ofertas públicas sin credenciales. Verificar la respuesta y el acceso desde el navegador en el entorno de destino. La política predeterminada de los Familiars bloquea esta consulta externa. Como alternativa, se pueden introducir ofertas a mano o seguir los enlaces de búsqueda. [API de Greenhouse](https://docs.greenhouse.io/job-board.html) |
| LinkedIn, Google y portales regionales | Enlaces externos. Comprobarlos antes de publicar. Si cambia un destino, se pueden introducir ofertas a mano. |
| Kotodama Familiar | Alojamiento previsto para la demo. Verificar la raíz de publicación, las cabeceras y la revisión desplegada. La edición personal tendrá su propio método de inicio local. |

Revisar el inventario antes de cada publicación y cada trimestre entre versiones. Para cualquier dependencia nueva, registrar su finalidad, versión o API, soporte oficial, compatibilidad y posible sustitución. Señalar las que pierdan soporte en los próximos 12 meses. Si el proveedor no publica un plazo, documentar la incertidumbre y comprobar una alternativa. Volver a probar el flujo afectado tras cada actualización.

### Ashby

La consulta de [ofertas públicas de Ashby](https://developers.ashbyhq.com/docs/public-job-posting-api) se inicia en el navegador. Si la fuente falla, se conserva la última comprobación correcta y se puede abrir la página de empleo.
