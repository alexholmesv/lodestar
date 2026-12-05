# Cómo usar Lodestar

[English](user-guide.md) · [Instalación](../README.es.md) · [Seguridad y privacidad](security.es.md)

## Configura tu búsqueda

Elige los datos de ejemplo para practicar con registros ficticios o indica el puesto que buscas para abrir tu propio espacio. En el apartado de mercados e idiomas, elige dónde quieres buscar y en qué idioma quieres redactar tus documentos y mensajes. El idioma de la pantalla inicial se elige por separado. En **CV library**, guarda tu perfil profesional y las versiones del CV que quieras reutilizar.

Los nombres de los apartados se indican tal como aparecen en la interfaz.

En la edición personal, después de elegir el puesto que buscas, pulsa **Importar CV y revisar datos**. Selecciona un CV en Word, texto o PDF con texto seleccionable de hasta 2 MB, o pega su contenido. Los PDF requieren `pdftotext` de Poppler. Una vez configurada la IA local, pulsa **Leer CV con IA**. La IA local propone datos de contacto, experiencia y formación. Abre **Consultar el texto del CV** para cotejar los datos, corrige o elimina lo que haga falta y confirma la revisión antes de guardar el perfil. El texto extraído se guarda como variante del CV y la extensión opcional de Chrome puede rellenar formularios con los datos confirmados. La importación está disponible en la edición personal. [Poppler](https://poppler.freedesktop.org/)

**Importa tu perfil de LinkedIn.** Tras elegir el puesto que buscas, pulsa **Importar datos de LinkedIn**. También encontrarás esta opción en **CV library**.

1. En un ordenador, abre LinkedIn y entra en **Yo → Ajustes y privacidad → Privacidad de datos → Descargar tus datos**.
2. Selecciona **Perfil**, **Puestos** y **Formación**. Si quieres incluir otros datos, añade **Correo electrónico**, **Números de teléfono**, **Aptitudes**, **Idiomas** o **Certificaciones**. Pulsa **Solicitar archivo** y descarga el ZIP cuando LinkedIn te avise por correo.
3. Arrastra el ZIP sin descomprimir a la zona de importación o selecciona el archivo. Si ya lo descomprimiste, puedes seleccionar los CSV compatibles.
4. En **Revisa los datos importados**, comprueba los campos destacados con el original. Completa las fechas y los datos de contacto que falten, confirma la revisión y guarda el perfil. Los datos que ya tenías guardados se conservan. Si el archivo solo contiene correos antiguos o sin confirmar, el campo queda vacío.

La importación lee los datos de la candidatura en tu ordenador sin usar IA ni conectar tu cuenta de LinkedIn. Admite un ZIP de hasta 10 MB o archivos CSV de hasta 512 KB cada uno. [Ayuda de LinkedIn para descargar tus datos](https://www.linkedin.com/help/linkedin/answer/a1339364)

## Consulta tu progreso

En **Dashboard** puedes ver las ofertas guardadas que siguen abiertas, las candidaturas enviadas, las que llegaron a entrevista y las ofertas de contratación registradas. También muestra cuántos contactos de selección están pendientes, cuántos se han contactado y cuántos han respondido. Los recuentos se basan en fichas guardadas. Si escribes dos veces a la misma persona, solo se cuenta una vez. Para registrar una entrevista o una oferta de contratación, cambia la etapa de la candidatura. El hito se conserva al cerrar la ficha.

Abre **Actividad de la candidatura** en una candidatura enviada para registrar una respuesta de la empresa, del contacto de selección o tuya. Elige la fecha y añade una nota si te resulta útil. **Candidaturas con respuesta** cuenta una vez cada candidatura que haya recibido respuesta de la empresa o del contacto de selección.

## Registra y prepara tus entrevistas

En una candidatura enviada, elige **Pasar a entrevista** para añadir la primera ronda. Añade más rondas desde **Entrevistas** y actualiza su estado cuando se realicen o se cancelen. Cada ronda conserva su fecha, formato, notas y seguimiento. El panel cuenta la candidatura una vez y muestra las rondas por separado.

En una ronda, elige **Preparar entrevista**. Revisa los requisitos de la vacante, elige el idioma y añade ejemplos confirmados. Puedes traer ejemplos del CV aprobado para esa candidatura y editarlos o quitarlos antes de generar preguntas. **Generar preguntas** envía los datos visibles a Ollama en tu equipo. Las sugerencias tienen en cuenta la vacante y la ronda. Revísalas antes de usarlas. Con **Copiar resumen para practicar** puedes llevar esos datos a la herramienta que elijas. La demo muestra un ejemplo ficticio sin llamar a ningún modelo.

Elige **Practicar esta pregunta**, escribe tu respuesta y pulsa **Valorar con IA**. La pertinencia, la estructura, tus acciones y el resultado se valoran de 0 a 2. En una pregunta hipotética puedes explicar cómo comprobarías que tu propuesta ha funcionado. Usa los fragmentos y los comentarios para mejorar la respuesta y volver a intentarlo. La puntuación se basa en lo que escribas y sirve para practicar. No puede predecir la decisión de una empresa. Lodestar borra la respuesta y la valoración al cerrar la preparación.

Pulsa **Dictar respuesta** para usar el dictado local en un navegador compatible. Puede que antes tengas que configurar un paquete de idioma. Cuando termines, pulsa **Detener dictado** y revisa la transcripción editable antes de pedir una valoración. Si el dictado del navegador no está disponible, puedes escribir o usar el atajo de dictado de tu sistema. Consulta la configuración del sistema para saber cómo procesa el audio.

## Encuentra y revisa ofertas

1. En **Opportunities → Job search profile**, indica el puesto, otros nombres habituales, palabras clave y una ubicación. Lodestar usa esos datos para crear enlaces de búsqueda y señalar coincidencias. Abre cada enlace para ver los resultados en el portal correspondiente.
2. Añade una oferta que hayas encontrado o usa **Check a listing or scan a board** para consultar un tablón público de Greenhouse. Revisa la fuente, la ubicación, el permiso de trabajo y la información sobre patrocinio de visados. Las alertas indican qué conviene comprobar. No pueden confirmar que una vacante siga activa.
3. Si te interesa una oferta, pulsa **Prepare application**. Después, entra en **Applications** para revisar la oferta y preparar el envío.

En **Target companies** puedes guardar empresas por mercado. Marca una como prioritaria para ver antes sus ofertas. Si excluyes una empresa de la búsqueda, su historial se conserva. Añade un enlace público de Greenhouse o Ashby para consultar sus vacantes. Puedes activar una consulta diaria mientras Lodestar esté abierto. Si una consulta falla, se conservan los últimos resultados disponibles.

## Revisa el CV y la carta de presentación

Abre el borrador en **Application Studio**. Adapta el enfoque al puesto. Por ejemplo, para un puesto de producto puedes destacar el trabajo de descubrimiento y priorización que hayas hecho. Comprueba que cada resultado corresponde al proyecto correcto y que las herramientas, fechas y cifras coinciden con tu CV original.

Los borradores de Lodestar están disponibles en inglés y español. En **Use your own AI** puedes elegir por separado el idioma del CV, la carta y el mensaje. Elige un idioma del desplegable o selecciona **Other language** para escribir su nombre. Por ejemplo, puedes elegir alemán para el CV e inglés para el mensaje. Si dejas en blanco el idioma de la carta o del mensaje, se usa el del CV. Añade solo los logros que quieras compartir. Copia la instrucción y pégala en la herramienta de IA que prefieras. Si la IA detecta un dato que falta o una contradicción, le pedimos que devuelva una lista de preguntas. Pega la lista en **Answer questions from your AI** y pulsa **Load questions**. Responde a cada pregunta o marca **Leave this claim out** para omitir el dato. Copia la instrucción actualizada y vuelve a pegarla en la IA. Revisa el borrador final antes de llevarlo a Lodestar.

Para revisar el texto fuente, abre **Review vacancy and CV sources** e inicia la revisión. Marca qué requisitos de la oferta son obligatorios u opcionales. En el CV, marca los encabezados de proyecto y los datos verificados que hay debajo. Puedes elegirlos tú o copiar la instrucción para pedir sugerencias a la IA y cargar su respuesta. Confirma la selección antes de copiar la instrucción de redacción, que incluirá solo las líneas seleccionadas. Si editas el texto original, vuelve a iniciar la revisión.

**Prueba la IA local en la edición personal.** Abre Lodestar con el iniciador del ZIP. El asistente detecta Ollama o abre la descarga de su instalador oficial. Completa los pasos del sistema y vuelve al asistente. Cuando Ollama esté abierto, pulsa **Descargar modelo de IA**. Lodestar muestra el progreso y el tamaño aproximado de 2,5 GB. Puedes continuar sin IA y volver desde **Configurar IA local**. En la revisión, pulsa **Suggest selections with AI** y luego **Load suggestions**. Comprueba todas las selecciones. Al pulsar el botón, la solicitud va a Ollama en tu propio equipo. Tras confirmar las fuentes, pulsa **Check for gaps**. La IA añade hasta tres preguntas en el idioma del CV. Respóndelas o elige **Leave this claim out** para omitir el dato antes de copiar la instrucción de redacción. Puedes repetir la revisión tras responder. Los requisitos ya respondidos u omitidos en esta revisión se saltan. Para redactar, usa la herramienta de IA que prefieras. Si una línea contiene varios requisitos o un encabezado del CV junto con un dato, sepáralos en líneas distintas antes de revisarlos. [Descargar Ollama](https://ollama.com/download)

**Prioritise approved evidence** sugiere qué datos incluir primero. Responde a las preguntas pendientes y elige los datos exactos que quieras usar. Deja fuera las cifras sustituidas o en disputa. Lodestar muestra el texto aprobado y su proyecto en el orden sugerido para revisarlos y copiarlos. Para reutilizar un dato, abre el borrador, coloca el cursor, elige el dato debajo del editor y pulsa **Insert at cursor**. Lodestar conserva el texto original y usa el proceso de revisión del borrador. En el CV también se incluye el encabezado del proyecto.

Para guardar un dato confirmado, pulsa **Save answer for reuse** en la pregunta. En otra candidatura, abre **Reuse a saved CV answer**, elige el dato y añádelo. Comprueba que sea pertinente para el puesto. Los cambios y las omisiones en la lista se aplican a esa candidatura. Las respuestas guardadas forman parte del espacio de trabajo y de sus copias de seguridad.

Pulsa **Save changes** para guardar tus ediciones y aprueba cada documento cuando esté listo. Si modificas contenido aprobado, puede que tengas que aprobarlo de nuevo. **Preview CV PDF** sigue visible encima del editor al cambiar de documento. Abre **CV PDF preview** para comprobar el orden de lectura, el espaciado y los saltos de página. El PDF tiene texto seleccionable y un máximo de dos páginas. Para japonés u otros sistemas de escritura que la fuente del PDF integrado no admite, pulsa **Print or save PDF** en la vista previa. En Chrome, elige guardar como PDF, usa A4 y desactiva los encabezados y pies de página. Si lo envías por correo, adjunta el archivo manualmente. También puedes descargarlo en Word. Comprueba el archivo exportado antes de compartirlo.

## Presenta tu candidatura en la web de la empresa

Cada candidatura muestra una acción principal. Abre **Other actions** para volver a otro paso. Una candidatura enviada sigue visible cuando pasa a entrevista o a una oferta de contratación. En **Applications**, aprueba la oferta y los dos documentos. **Apply** abre la página de candidatura y te da acceso a los archivos aprobados y a los datos del perfil para autocompletar. Si usas la extensión opcional de Chrome, ábrela en el formulario de la empresa, pega el perfil y elige qué campos quieres rellenar. Adjunta los archivos revisados, comprueba el formulario y envíalo. Marca la candidatura como enviada en Lodestar para actualizar el seguimiento. [Instalar la extensión de Chrome](../chrome-helper/README.es.md)

## Contacta con profesionales de selección

En **Recruiters**, busca por nombre o mercado, o añade un contacto. Revisa la persona destinataria y su fuente, si está disponible. Si la ficha indica un portal en lugar de un correo, usa ese portal con los documentos revisados.

Para escribir por correo, edita la dirección, el asunto y el mensaje. Aprueba por separado el mensaje, el CV y la carta. La edición pública exporta un borrador de correo con los archivos adjuntos. Ábrelo en un programa de correo compatible, comprueba el destinatario y envíalo desde allí. También puedes descargar cada documento por separado. Marca el contacto como **Contacted** o **Replied** para que se vea el avance en la lista. La instalación privada tiene su propia conexión con Gmail, sincronización entre dispositivos y búsqueda de ofertas.

## Conserva o traslada tu espacio

La demo en línea recuerda los cambios en el mismo navegador durante un máximo de siete días. El iniciador personal guarda el espacio en SQLite en el ordenador. Si la base está vacía, puede importar el espacio del navegador actual. Espera a que aparezca **Saved to local database** antes de cerrar. Si otra ventana guardó una revisión más reciente, exporta tus cambios antes de pulsar **Load saved disk copy**. Usa **Export backup** para guardar una copia o cambiar de equipo. En **CV library**, restaura el archivo en la misma modalidad de espacio. Revisa y aprueba de nuevo los borradores restaurados. Guarda la copia en un lugar privado, ya que puede contener el texto de tu CV, tus datos de contacto y fichas de selección.

En el [plan de versiones](release-plan.es.md) puedes consultar el trabajo pendiente, incluidas las conexiones opcionales con IA y el paquete de instalación.

## Centro de privacidad

Abre el **Centro de privacidad** en la esquina inferior derecha de Lodestar para saber dónde se guarda tu espacio y qué ocurre al usar la IA, importar archivos, enviar correo o rellenar formularios. Pulsa **Información de privacidad** junto a una acción para ir directamente a la explicación. En la edición instalada, el espacio se guarda en SQLite en tu ordenador. La demo usa almacenamiento temporal del navegador. [Cómo trata Lodestar tus datos](security.es.md)

## Trasladar tu espacio privado a este ordenador

En tu espacio de Lodestar en línea, pulsa **Export backup**. Abre la aplicación descargada con su iniciador, elige tu espacio personal y pulsa **Importar espacio** en la cabecera. Elige el archivo JSON y revisa las cantidades antes de confirmar. Se restauran tus contactos, ofertas, CV, borradores y el seguimiento registrado en SQLite. Si quieres conservar tus datos locales, guarda una copia antes de sustituirlos. Las ofertas y los borradores importados se vuelven a aprobar. Para añadir solo contactos, usa **Recruiters → Importar contactos de una copia**.
