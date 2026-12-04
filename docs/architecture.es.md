# Arquitectura de Lodestar

[English](architecture.md)

[Guía de uso](user-guide.es.md) · [Seguridad y privacidad](security.es.md)

Lodestar es una aplicación estática que se ejecuta en el navegador. La demo utiliza registros ficticios y una copia local que caduca. La configuración local actual guarda los datos en el navegador entre sesiones. La edición personal descargable es un objetivo de la publicación.

| Área | Punto de entrada | Responsabilidad |
| --- | --- | --- |
| Espacio de trabajo | [app.js](../client/app.js), [workspace-storage.js](../client/workspace-storage.js) | Navegación y registros, con un módulo separado para leer y guardar datos. La copia de la demo caduca a los siete días. |
| Búsqueda y revisión | [search-profile.js](../client/search-profile.js), [screening.js](../client/screening.js) | Criterios de búsqueda, coincidencias, procedencia de las ofertas y autorización de trabajo. [greenhouse-board.js](../client/greenhouse-board.js) gestiona la consulta opcional a Greenhouse. |
| Aprobaciones | [packs.js](../client/packs.js), [applications.js](../client/applications.js) | Revisión de documentos y requisitos para preparar una candidatura. La aprobación queda vinculada al contenido y al canal revisados. |
| Documentos | [cv-pdf.js](../client/cv-pdf.js), [mail-format.js](../client/mail-format.js) | Paginación común para la vista previa y la exportación del CV, comprobaciones y creación de archivos adjuntos. |
| Autocompletado | [chrome-helper](../chrome-helper/) | Extensión opcional. Cada persona elige los campos que quiere rellenar en el sitio de la candidatura. |

## De la búsqueda a la candidatura

```mermaid
flowchart LR
  Search["Perfil de búsqueda"] --> Listing["Oferta guardada"]
  Listing --> Review["Revisión de la fuente, el permiso de trabajo y la oferta"]
  Listing --> Draft["Borradores del CV y la carta"]
  Review --> Queue["Candidatura aprobada"]
  Draft --> Queue
  Queue --> Export["Exportación a PDF y Word"]
  Queue --> Form["Formulario que envía la persona candidata"]
```

El perfil combina un puesto objetivo, títulos alternativos y palabras clave opcionales. Alimenta los enlaces de búsqueda y filtra las ofertas públicas de Greenhouse cuando la política del alojamiento permite consultarlas. También se pueden introducir ofertas a mano. La coincidencia con el perfil, la procedencia y la autorización de trabajo se evalúan por separado. Por ejemplo, el título puede encajar aunque todavía falte comprobar la fuente.

La cola de candidaturas comprueba que la oferta coincide con los datos aprobados, que el resultado de la revisión permite continuar y que los documentos asociados están aprobados. El formulario de la empresa se abre en otra pestaña. Cada persona revisa y envía su candidatura y después la marca como enviada en Lodestar.

El contacto con reclutadores sigue otro flujo. Para exportar un borrador de correo hay que aprobar el mensaje, el CV y la carta. Lodestar genera el borrador con los archivos adjuntos para abrirlo en un cliente de correo.

## Cómo se mantiene la coherencia entre aprobación y exportación

Al aprobar una oferta, se guarda una copia de los campos revisados. La aprobación de cada documento se compara con el texto, el asunto y el destinatario o portal actuales. Si cambian esos valores, se pierde la aprobación. El panel vuelve a comprobar el estado antes de abrir el formulario o exportar los documentos aprobados.

El generador calcula la distribución de páginas en cada renderizado. La vista previa dibuja esa distribución en la pantalla y la exportación genera un PDF con texto seleccionable. Ambos usan el mismo diseño de una columna y el límite de dos páginas. El texto exportado presenta la formación y las competencias en apartados consecutivos. La validación detecta casos como encabezados duplicados y marcadores pendientes de completar. El borrador de correo adjunta un CV generado con el mismo mecanismo.

## Cómo se guarda el espacio de trabajo

El espacio de trabajo reúne contactos, ofertas, versiones del CV, borradores y aprobaciones. Cada conjunto de documentos queda vinculado por identificador a un contacto o a una oferta. El módulo de almacenamiento lee y escribe una copia JSON en el origen actual del navegador. La copia local puede recuperar el formato de almacenamiento anterior.

La caché de la demo tiene una fecha de caducidad fija. El navegador puede recuperarla durante siete días y la siguiente visita tras el vencimiento descarta los datos caducados. La copia local utiliza otra clave y guarda los datos entre sesiones. Para cambiar de ordenador se puede exportar y restaurar una copia JSON. La edición pública actual no sincroniza datos automáticamente ni resuelve conflictos entre dispositivos.

El iniciador local incorpora un módulo de SQLite en `packaging/workspace_db.py`. Guarda una copia con número de revisión por modalidad en la carpeta de datos de la persona usuaria. Cada escritura comprueba la revisión esperada dentro de una transacción. Las pruebas del paquete usan una base de datos temporal. El navegador abre la última copia de SQLite cuando se usa el iniciador. Si la base está vacía, puede importar los datos guardados en ese navegador. La aplicación encadena las escrituras y se detiene si detecta un conflicto de revisión. La demo y la configuración con un servidor estático siguen usando el almacenamiento del navegador.

La extensión opcional recibe los datos de contacto cuando la persona copia y pega el perfil de autocompletado. Ese perfil incluye el origen del sitio de destino. La extensión lo compara con la pestaña activa y rellena únicamente los campos compatibles que se seleccionen.

## Despliegue y verificación

La versión se distribuye en un ZIP. El iniciador sirve los archivos estáticos en una dirección local y abre el navegador. El navegador guarda el espacio de trabajo en ese origen y el iniciador se comunica con Ollama en el mismo ordenador para las funciones opcionales de Qwen.

Los cambios se revisan en `staging` y la revisión aprobada pasa a `main`. El [plan de publicación](release-plan.es.md) indica qué se ha comprobado y qué queda pendiente. Ejecuta `node --test` para correr las [pruebas de regresión](../tests/). Estas pruebas simulan el DOM. El diseño en pantalla y la instalación se comprueban antes de publicar.

Candidaturas consulta las aprobaciones de la oferta y los documentos a través de `client/application-rules.js`. Este módulo comprueba si la candidatura está lista sin modificar los datos ni dibujar la pantalla. Conserva el formato de aprobación guardado. `client/applications.js` muestra los pasos y vuelve a comprobarlos antes de abrir el formulario o exportar los documentos aprobados.

`client/cv-preview.js` gestiona el diálogo de vista previa, la representación en pantalla y las descargas del CV. Lee el borrador activo de `client/packs.js`, utiliza los generadores de documentos y libera el PDF temporal al cerrar el diálogo.

## Pruebas de integración en el navegador

Desde la raíz del repositorio, ejecuta `npm ci`, `npx playwright install chromium --only-shell` y `npm run test:browser`. Las pruebas crean un ZIP temporal y una base SQLite vacía, y recorren el flujo de candidatura con datos ficticios. Las respuestas de IA local se simulan. No hace falta tener Ollama ni una cuenta.
