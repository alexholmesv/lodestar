# Lodestar

**Un espacio de búsqueda de empleo local de Alexander Holmes, gestor de proyectos tecnológicos**

Echo de menos la época en que cualquiera podía crear algo útil y compartirlo en internet con quien lo necesitara. Hoy, demasiadas herramientas de uso cotidiano quedan detrás de un muro de pago. Creé Lodestar con aquel espíritu. Cualquiera puede usarlo gratis, porque creo que las personas deberían poder automatizar sus propias tareas sin tener que pagar por ello.

Lodestar nació de mi propia búsqueda de empleo. Quería dedicar menos tiempo a seguir ofertas y preparar documentos sin perder el control sobre lo que enviaba. Un correo escrito con prisas, un CV con errores o una avalancha de candidaturas hacen perder tiempo y pueden dañar relaciones. A mí ya me ayuda. Si a alguien más le devuelve tiempo durante su búsqueda, para mí ya es un logro.

## Cómo dirigí el desarrollo

La IA escribió buena parte del código. Yo dirigí la arquitectura, el diseño, la selección de dependencias y las decisiones de publicación, con el rigor que aplico como gestor de proyectos tecnológicos. Definí cómo revisar, probar y publicar cada cambio. Esa es la capacidad que quiero mostrar.

## Qué se puede probar

Guarda una oferta, comprueba su fuente y los requisitos de permiso de trabajo, y revisa y aprueba los documentos en Application Studio. El panel muestra el avance de las candidaturas y las entrevistas. El contacto con selección se gestiona por separado.

## Cómo funciona

Un iniciador en Python abre la aplicación en el navegador y guarda los datos en SQLite. La base queda fuera de la carpeta de la aplicación para conservarla al actualizar. Cada guardado comprueba la revisión anterior para proteger los cambios más recientes. La futura página de Kotodama enlazará a la descarga y a una demo interactiva con datos ficticios.

## Decisiones de ingeniería

**Dejar la decisión en manos de la persona.** Lodestar automatiza la preparación y el seguimiento. Quien busca empleo revisa los datos y decide qué enviar.

**Ejecutar la IA en local.** Con Qwen local, las instrucciones y las respuestas se procesan en el ordenador.

**Conservar el origen de cada dato.** Qwen detecta dudas y ordena la experiencia confirmada. Lodestar conserva el texto de cada dato y lo asocia a su empresa. Si cambia el documento, se vuelve a revisar y aprobar.

**Facilitar el mantenimiento.** La revisión de ofertas, las aprobaciones, el almacenamiento y la exportación están separados. La vista previa y el PDF comparten maquetación. Probamos las migraciones, los guardados desde revisiones antiguas y el ZIP recién extraído.

**Probar la seguridad desde el inicio.** Las pruebas cubren la nueva aprobación tras una edición, el rechazo de escrituras desde otros orígenes, la separación de espacios y el autocompletado en la web prevista. La guía recoge las comprobaciones y lo que queda pendiente.

## Estado del proyecto

La versión en revisión incluye SQLite, configuración guiada de IA local y revisión de candidaturas. Siguen pendientes la redacción local completa, las pruebas en equipos limpios y el módulo de entrevistas.

[Código y documentación técnica](https://github.com/alexholmesv/job-hunt-portfolio/tree/feat/workspace-ui) · [Pruebas de seguridad](https://github.com/alexholmesv/job-hunt-portfolio/blob/feat/workspace-ui/docs/security.es.md)
