# Lodestar

**Un espacio de búsqueda de empleo local de Alexander Holmes, gestor de proyectos tecnológicos**

Echo de menos la época en que cualquiera podía crear algo útil y compartirlo en internet con quien lo necesitara. Hoy, demasiadas herramientas de uso cotidiano quedan detrás de un muro de pago. Creé Lodestar con aquel espíritu. Cualquiera puede usarlo gratis, porque creo que las personas deberían poder automatizar sus propias tareas sin tener que pagar por ello.

Lodestar nació de mi propia búsqueda de empleo. Quería dedicar menos tiempo a seguir ofertas y preparar documentos sin perder el control sobre lo que enviaba. Un correo escrito con prisas, un CV con errores o una avalancha de candidaturas hacen perder tiempo y pueden dañar relaciones. A mí ya me ayuda. Si a alguien más le devuelve tiempo durante su búsqueda, para mí ya es un logro.

## Cómo dirigí el desarrollo

La IA escribió buena parte del código. Diseñé la arquitectura y fijé desde el inicio cómo elegir dependencias, probar cambios y publicar versiones. Mi trabajo fue dejar una aplicación que otra persona con experiencia pueda entender, mantener y ampliar.

## Qué se puede probar

Guarda una oferta y comprueba su fuente y los requisitos de permiso de trabajo. Application Studio prepara un CV, una carta y un correo de presentación editables a partir de la empresa, el puesto y la experiencia que aportes. El panel muestra las candidaturas y las entrevistas.

## Cómo funciona

Un iniciador en Python abre la aplicación en el navegador y guarda los datos en SQLite. La base queda fuera de la carpeta de la aplicación para conservarla al actualizar. Cada guardado comprueba la revisión anterior para proteger los cambios más recientes. La futura página de Kotodama enlazará a la descarga y a una demo interactiva con datos ficticios.

## Decisiones de ingeniería

**Dejar la decisión en manos de la persona.** Lodestar prepara los borradores. Tú revisas el texto, apruebas lo que esté listo y decides cuándo enviarlo.

**Ejecutar la IA en local.** Tus datos, tus borradores y las consultas a Qwen local se quedan en tu ordenador. Cada empresa recibe los documentos que tú decidas compartir.

**Conservar el origen de cada dato.** Qwen detecta dudas y ordena la experiencia confirmada. Lodestar puede insertar tus datos tal como los escribiste. Si falta un dato, puedes confirmarlo u omitirlo. Cualquier cambio exige revisar de nuevo la aprobación correspondiente.

**Facilitar el mantenimiento.** La revisión de ofertas, las aprobaciones, el almacenamiento y la exportación tienen límites claros y pruebas propias. Cada descarga se ejecuta en su ordenador. Más instalaciones no añaden carga a una base de datos de CV ni a un servicio de IA compartido.

**Probar la seguridad desde el inicio.** Probamos la aprobación tras editar, el rechazo de escrituras de otros sitios, la separación de espacios y el autocompletado en la web prevista.

## Estado del proyecto

La versión en revisión incluye SQLite, configuración guiada de IA local y revisión de candidaturas. Siguen pendientes la redacción local completa, las pruebas en equipos limpios y el módulo de entrevistas.

[Código y documentación técnica](https://github.com/alexholmesv/job-hunt-portfolio/tree/feat/workspace-ui) · [Pruebas de seguridad](https://github.com/alexholmesv/job-hunt-portfolio/blob/feat/workspace-ui/docs/security.es.md)
