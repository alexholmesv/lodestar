# Lodestar

**Un espacio de búsqueda de empleo local diseñado por Alexander Holmes**

Echo de menos la época en que cualquiera podía crear algo útil y compartirlo en internet con quien lo necesitara. Hoy, demasiadas herramientas de uso cotidiano quedan detrás de un muro de pago. Creé Lodestar con aquel espíritu. Cualquiera puede usarlo gratis, porque creo que las personas deberían poder automatizar sus propias tareas sin tener que pagar por ello.

Lodestar nació de mi propia búsqueda de empleo. Quería dedicar menos tiempo a seguir ofertas y preparar documentos sin perder el control sobre lo que enviaba. Un correo escrito con prisas, un CV con errores o una avalancha de candidaturas hacen perder tiempo y pueden dañar relaciones. A mí ya me ayuda. Si a alguien más le devuelve tiempo durante su búsqueda, para mí ya es un logro.

## Qué se puede probar

Elige un puesto, guarda una oferta y comprueba su fuente y los requisitos de permiso de trabajo. Revisa y aprueba el CV y la carta en Application Studio. El panel muestra las ofertas abiertas, las candidaturas enviadas y las que llegaron a entrevista. El contacto con selección tiene su propio recorrido.

## Cómo funciona

Un iniciador en Python abre la aplicación en el navegador y guarda los datos en SQLite. La base queda fuera de la carpeta de la aplicación para conservarla al actualizar. Cada guardado comprueba la revisión anterior para proteger los cambios más recientes. La futura página de Kotodama enlazará a la descarga y a una demo interactiva con datos ficticios.

## Decisiones de ingeniería

**Dejar la decisión en manos de la persona.** Lodestar automatiza la preparación y el seguimiento. Quien busca empleo revisa los datos y decide qué enviar. La idea es reducir el estrés y recuperar tiempo para el resto de la vida.

**Ejecutar la IA en local.** Con Qwen local, las instrucciones y las respuestas se procesan en el ordenador. Los equipos de selección reciben los documentos que la persona decida compartir.

**Conservar el origen de cada dato.** Qwen, ejecutado en local, ayuda a detectar dudas y ordenar la experiencia confirmada. Lodestar inserta los datos originales en el orden sugerido y mantiene cada resultado asociado a su empresa. Se pueden editar los documentos. Si cambia un texto ya revisado, hay que aprobarlo de nuevo antes de exportar el correo con sus adjuntos aprobados o continuar con el envío de la candidatura.

**Facilitar el mantenimiento.** Distintos módulos comprueban ofertas, gestionan aprobaciones, guardan datos y generan PDF. La vista previa y el PDF comparten la maquetación. Las pruebas cubren migraciones, aprobaciones, revisiones antiguas y el paso al formulario. Revisamos el código en staging y comprobamos que el ZIP se pueda volver a generar.

## Estado del proyecto

La versión en revisión incluye el panel, la revisión de candidaturas, SQLite y la configuración guiada de la IA local. La migración se probó con datos ficticios en dos perfiles limpios de Chrome. Siguen en desarrollo la redacción local completa, las pruebas en equipos limpios y el módulo de entrevistas.

[Consultar el código y la documentación técnica](https://github.com/alexholmesv/job-hunt-portfolio/tree/feat/workspace-ui)
