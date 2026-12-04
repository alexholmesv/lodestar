# Lodestar

**Un espacio de búsqueda de empleo local diseñado por Alexander Holmes**

Lodestar nació de mi propia búsqueda de empleo. Quería reunir en un solo sitio las ofertas que me interesaban, el contacto con selección y los documentos de cada candidatura. También quería poder comprobar de dónde salía cada dato y qué versión del CV estaba lista para enviar. Lo estoy desarrollando como una descarga gratuita para ordenador que se abre en el navegador.

## Qué se puede probar

Elige un puesto, guarda una oferta y revisa su fuente y los requisitos de permiso de trabajo. En Application Studio puedes revisar el CV y la carta, abrir la vista previa del PDF y aprobar las versiones que quieras usar. El contacto con selección tiene su propio recorrido. El panel muestra las ofertas abiertas, las candidaturas enviadas y las que llegaron a entrevista. Tú decides qué enviar y cuándo.

## Cómo funciona

La aplicación se abre en el navegador. Un pequeño iniciador en Python funciona en el mismo ordenador, sirve la interfaz y guarda el espacio personal en SQLite. La base de datos queda fuera de la carpeta de la aplicación para conservar los datos al actualizar. Cada guardado comprueba la revisión anterior para evitar que una pestaña sobrescriba cambios más recientes. La futura página de Kotodama enlazará a la descarga y a una demo interactiva aparte con datos ficticios.

## Decisiones de ingeniería

**Conservar el origen de cada dato.** Qwen, ejecutado en local, ayuda a detectar dudas y ordenar la experiencia confirmada. Lodestar inserta los datos originales en el orden sugerido y mantiene cada resultado asociado a su empresa. Se pueden editar los documentos. Si cambia un texto ya revisado, hay que aprobarlo de nuevo antes de exportar el correo con sus adjuntos aprobados o continuar con el envío de la candidatura.

**Facilitar el mantenimiento.** La comprobación de ofertas, las reglas de aprobación, el almacenamiento y la generación de PDF viven en módulos separados. Por ejemplo, la vista previa y el PDF comparten la misma maquetación. Las pruebas cubren migraciones, cambios en las aprobaciones, guardados con una revisión antigua y el paso al formulario. Antes de publicar se revisa el código en staging y se comprueba que el ZIP se pueda volver a generar.

## Estado del proyecto

La versión en revisión incluye el panel, la revisión de candidaturas, SQLite y la configuración guiada de la IA local. La migración se probó con datos ficticios en dos perfiles limpios de Chrome. Siguen en desarrollo la redacción local completa, las pruebas en equipos limpios y el módulo de entrevistas.

[Consultar el código y la documentación técnica](https://github.com/alexholmesv/job-hunt-portfolio/tree/feat/workspace-ui)
