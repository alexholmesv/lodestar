# Arquitectura de Job Hunt

[English](architecture.md)

Job Hunt es una aplicación estática que se ejecuta en el navegador. La demo utiliza registros ficticios y una copia local que caduca. La configuración local actual guarda los datos en el navegador entre sesiones. La edición personal descargable es un objetivo de la publicación.

| Área | Punto de entrada | Responsabilidad |
| --- | --- | --- |
| Espacio de trabajo | [app.js](../client/app.js), [workspace-storage.js](../client/workspace-storage.js) | Navegación y registros, con un módulo separado para leer y guardar datos. La copia de la demo caduca a los siete días. |
| Búsqueda y revisión | [search-profile.js](../client/search-profile.js), [screening.js](../client/screening.js) | Criterios de búsqueda, coincidencias, procedencia de las ofertas y autorización de trabajo. La consulta a Greenhouse se encuentra en el punto de entrada de la aplicación. |
| Aprobaciones | [packs.js](../client/packs.js), [applications.js](../client/applications.js) | Revisión de documentos y requisitos para preparar una candidatura. La aprobación queda vinculada al contenido y al canal revisados. |
| Documentos | [cv-pdf.js](../client/cv-pdf.js), [mail-format.js](../client/mail-format.js) | Paginación común para la vista previa y la exportación del CV, comprobaciones y creación de archivos adjuntos. |
| Autocompletado | [chrome-helper](../chrome-helper/) | Extensión opcional. Cada persona elige los campos que quiere rellenar en el sitio de la candidatura. |

## Datos y despliegue

La demo y la copia local usan claves de almacenamiento distintas. Los datos se pueden trasladar manualmente mediante exportación y restauración. Los enlaces de búsqueda y la consulta opcional al portal de empleo conectan con proveedores externos. La demo está pensada para alojarse como Familiar en Kotodama, que sirve los archivos estáticos. La documentación interna de la plataforma y su motor está en el repositorio de Kotodama.

Los cambios se revisan en `staging` y la revisión aprobada pasa a `main`. El [plan de publicación](release-plan.es.md) indica qué se ha comprobado y qué queda pendiente. Ejecuta `node --test` para correr las [pruebas de regresión](../tests/). Estas pruebas simulan el DOM. El diseño en pantalla y la instalación se comprueban antes de publicar.
