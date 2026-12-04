# Plan de publicación de Lodestar

[English · detalle de fases y calendario](release-plan.md)

Lodestar se distribuye como aplicación web descargable desde GitHub. Cada persona abre la aplicación en su navegador y conserva sus datos en su ordenador. El modo de ejemplo utiliza datos ficticios.

1. **Establecer la base.** Documentar la arquitectura y añadir pruebas de los flujos existentes y comprobaciones en GitHub.
2. **Separar responsabilidades.** Independizar las reglas de búsqueda, revisión, almacenamiento, aprobación y exportación de los controles de la interfaz. Conservar los datos guardados y cubrir las refactorizaciones con pruebas.
3. **Mejorar la experiencia.** Completar los flujos principales en español e inglés. Revisar la interfaz en ordenador y móvil, la navegación por teclado y los mensajes de error.
4. **Preparar la descarga y el inicio local.** Verificar que el ZIP se pueda abrir en macOS y Windows, que el navegador se inicie y que el espacio de trabajo se conserve.
5. **Verificar la versión candidata.** Revisar búsqueda, visados y fuentes, aprobaciones, vista previa y exportación del CV, restauración de copias, caducidad de la demo, accesibilidad y ausencia de datos privados en los archivos publicados. Documentar cómo volver a la versión anterior.
6. **Publicar.** Revisar la integración de `staging` en `main` y publicar el ZIP verificado. Compartir el enlace de descarga y una presentación del modo de ejemplo.

El inventario bilingüe de dependencias registra los plazos de soporte. La revisión de privacidad documentará el almacenamiento, las copias de seguridad, las solicitudes externas, los registros del alojamiento y las obligaciones aplicables. Comprueba por separado las fuentes de ofertas y sus solicitudes desde el navegador.

**Estado.** Las pruebas iniciales, la separación del almacenamiento y las comprobaciones de mantenimiento están en ramas de revisión. Quedan pendientes las comprobaciones de GitHub, las pruebas en navegador y la verificación de instalación y despliegue. La estimación inicial es de 12 a 15 días laborables, sujeta al acceso a los entornos y a los resultados de las pruebas.

## Avance · 2 de diciembre de 2026

- La vista previa alojada consultó en Chrome la fuente de Ashby de Hiya. Las empresas prioritarias se pueden consultar en grupo y se puede activar una comprobación diaria mientras Lodestar está abierto. Si una fuente falla, se conserva su resultado anterior. Queda pendiente la comprobación con Lodestar cerrado.
- El ZIP de uso personal arrancó en una carpeta recién descomprimida. Incluye iniciadores para macOS y Windows y requiere Python 3.
- La rama de integración reúne el aviso de privacidad, la restauración de copias, la búsqueda por empresa y el ZIP. Antes de publicar quedan las comprobaciones de GitHub, el arranque en equipos limpios con macOS y Windows y las pruebas de navegador.

La interfaz se limita al inglés y al español. La configuración inicial ofrece ambos idiomas. Completar la traducción del espacio de trabajo sigue pendiente de verificación. La edición instalada debe permitir elegir por separado el idioma de cada CV, carta y mensaje, con independencia del idioma de la interfaz. El desplegable recoge los idiomas más habituales y permite escribir otro si hace falta. Si no se indica otro idioma para la carta o el mensaje, se usa el del CV. El modelo local debe respetar esas opciones y permitir editar y revisar cada borrador. Permite elegir cualquier idioma de redacción. Prueba escrituras latinas, cirílicas, devanagari, de derecha a izquierda y de Asia oriental. Comprueba por separado el idioma de las preguntas, la fidelidad a los datos, la naturalidad y el formato en PDF y Word. Indica los idiomas verificados en cada versión.

En una prueba local con varios idiomas, Qwen generó un punto del CV en alemán, un párrafo de la carta en francés y un mensaje en inglés. En alemán confundió la fecha de puesta en producción con la de inicio del proyecto y en francés añadió afirmaciones sin confirmar. Respetar los idiomas solicitados y conservar los hechos originales son comprobaciones distintas.

### Redacción en distintos idiomas

La [prueba de idiomas](../experiments/evaluate_cv_languages.py) cubre el francés, el búlgaro, el portugués, el hindi y el árabe. Ejecuta `python3 -B experiments/evaluate_cv_languages.py`. Usa datos ficticios y un modelo Qwen instalado en el equipo. Primero comprueba si el modelo pregunta por una herramienta no confirmada. Después revisa un punto del CV, un párrafo de la carta y un mensaje tras simular la decisión de omitir esa herramienta.

Qwen preguntó por la herramienta en los cinco idiomas y conservó el 18% en los 15 borradores. Cambió o desdibujó el significado de la mediana del tiempo de espera en todos. La prueba comprueba ahora el porcentaje y el indicador por separado. También hay que revisar la terminología, la naturalidad y los nombres de empresa, y probar el orden de lectura de derecha a izquierda, los caracteres y la exportación. Se pueden elegir idiomas y variantes regionales aunque todavía no se hayan verificado para una versión.

### Evaluación de IA local

La [prueba de redacción libre](../experiments/evaluate_local_cv.py) y la [prueba de selección de datos](../experiments/evaluate_cv_evidence.py) usan casos ficticios y solo consultan el servicio local de Ollama. Se ejecutan con Python 3 y un modelo ya instalado. Por ejemplo, ejecuta `python3 -B experiments/evaluate_cv_evidence.py qwen3:4b-instruct`. No se necesita un CV ni credenciales.

La prueba de redacción libre comprueba si el modelo pregunta por una herramienta no confirmada, distingue los resultados de dos empresas, respeta una cifra corregida en español y se ciñe a los datos en japonés. Qwen añadió una explicación sin confirmar en inglés. Gemma redactó al mismo tiempo que hacía preguntas en español y japonés. Ministral también añadió resultados sin confirmar y formuló preguntas innecesarias. DeepSeek alcanzó el límite de salida con JSON incompleto.

La segunda prueba propone dos acciones. El modelo puede hacer preguntas o devolver identificadores de datos confirmados. Así, Lodestar podría usar esos datos sin pedir al modelo que redacte nuevos resultados. La prueba comprueba el formato, los identificadores y la acción esperada en cada uno de los cuatro casos. La comparación es pequeña y el caso de preguntas solo cubre el inglés.

| Modelo instalado | Prueba de selección | Qué falló |
| --- | --- | --- |
| Qwen3 4B Instruct | 3 de 4 | Eligió los identificadores correctos, pero omitió la pregunta sobre AutoCAD. |
| Gemma 4 E2B | 1 de 4 | Preguntó por AutoCAD y después formuló preguntas innecesarias en los tres casos con datos suficientes. |
| Ministral 3 3B | 1 de 4 | Preguntó por AutoCAD y después formuló preguntas innecesarias en los tres casos con datos suficientes. |
| DeepSeek R1 8B | 0 de 4 en la primera prueba de selección | Alcanzó el límite de salida en los cuatro casos. Los otros tres modelos se volvieron a probar con instrucciones más precisas sobre a quién dirigir las preguntas. |

La redacción local automática sigue fuera del flujo predeterminado. El siguiente prototipo debe detectar los datos que faltan en una fase separada, mostrar las preguntas a la persona candidata y redactar solo con los datos que haya aprobado. Antes de elegir un modelo predeterminado, hay que añadir casos de preguntas en español y japonés.

### Prueba de Qwen en dos fases

Ejecuta la [prueba de diálogo](../experiments/evaluate_cv_dialogue.py) con `python3 -B experiments/evaluate_cv_dialogue.py qwen3:4b-instruct`. Usa casos ficticios y respuestas preparadas. La primera llamada formula preguntas. Si la comprobación detecta una pregunta pertinente, la segunda llamada recibe solo el dato que aprobaría la persona candidata. La prueba redacta un punto del CV por caso. Las comprobaciones buscan datos concretos y errores conocidos. Una persona revisa el sentido de las preguntas y los resultados.

En la primera prueba, Qwen sugirió una de las cifras en conflicto al preguntar en español, hizo preguntas de más en japonés y añadió participantes y un grado de responsabilidad que no constaban en el caso en inglés. Tras ajustar las instrucciones, superó tres casos con preguntas y tres con información suficiente. Omitió AutoCAD en inglés, conservó la cifra corregida del 80% en español y describió la implantación en producción confirmada en japonés. Cuando los datos ya cubrían el requisito, no hizo preguntas en ninguno de los tres idiomas.

El resultado permite probar las dos fases con Qwen en un prototipo. Mantén la aprobación de los datos por parte de la persona candidata. Antes de elegir un modelo predeterminado, prueba con ofertas nuevas y completas y con borradores más largos, incluidos casos con datos contradictorios de distintas empresas. Quedan pendientes las pruebas de instalación y la revisión de las condiciones de distribución.

### Prueba con ofertas nuevas

La [prueba con ofertas completas](../experiments/evaluate_cv_vacancies.py) usa tres descripciones ficticias más largas y genera cuatro puntos para cada CV a partir de experiencias en distintas empresas. Ejecuta `python3 -B experiments/evaluate_cv_vacancies.py qwen3:4b-instruct`. La prueba evalúa las preguntas por separado. Si falla esa fase, el borrador se genera solo para diagnosticar el resultado a partir de los datos aprobados en el caso de prueba.

| Caso | Resultado de las preguntas | Borrador a partir de los datos aprobados |
| --- | --- | --- |
| Puesto de producto en inglés | Preguntó por la experiencia con Looker. Hizo otras dos preguntas, una sobre una habilidad deseable y otra sobre resultados ya documentados. | Omitió Looker y mantuvo el 68% de adopción y la reducción del 17% de solicitudes en sus empresas respectivas. |
| Puesto de proyectos en español | Detectó la discrepancia entre el 84% y el 96%, pero pidió explicar la diferencia en vez de confirmar la cifra correcta. También preguntó por datos ya confirmados. | Conservó el 84% en Cooperativa Faro y la reducción del 12% en Taller Sur. |
| Puesto de implantación en japonés | Formuló preguntas pese a contar con datos suficientes. Una sugería que la reducción de consultas en Hoshino Studio se debía a una implantación distinta en Aoba Hall. | Mantuvo la reducción del 15% en Hoshino Studio y conservó el papel de la persona candidata, que midió el resultado. |

Los 12 puntos redactados a partir de datos aprobados conservaron los hechos comprobados. La fase de preguntas sigue necesitando ajustes. Antes de integrar el modelo local en el flujo predeterminado, prueba una revisión de los datos requisito por requisito. Vincula cada pregunta propuesta con el requisito y los datos exactos, distingue los criterios opcionales y comprueba la atribución a cada empresa antes de mostrar la pregunta. Repite la prueba con ofertas nuevas y borradores más largos.

### Preguntas vinculadas a requisitos concretos

Ejecuta el [prototipo de preguntas](../experiments/evaluate_cv_requirement_links.py) con `python3 -B experiments/evaluate_cv_requirement_links.py qwen3:4b-instruct`. El prototipo reserva un campo por requisito obligatorio y pide a Qwen los identificadores de los datos correspondientes. Comprueba los identificadores antes de usarlos. Los criterios opcionales quedan fuera de esta fase. Si dos cifras difieren, solo se comparan si corresponden al mismo proyecto y al mismo indicador. Así, Lodestar puede formular la pregunta con el proyecto correcto y ambas cifras.

En la primera prueba hubo una coincidencia incorrecta entre herramientas de monitorización, un requisito duplicado en español y un campo de respuesta ausente en japonés. El formato revisado y las comprobaciones superaron tres casos ficticios. En inglés se preguntó por Datadog y se omitió la certificación opcional. En español se preguntó si la cifra correcta para el proyecto de Dársena era el 76% o el 89%, sin incluir el 91% de Vereda. En japonés no hubo preguntas y se mantuvieron separadas las dos empresas.

Los casos ya indican qué criterios son obligatorios y qué datos corresponden al mismo proyecto o indicador. El siguiente paso es comprobar si esos campos se pueden extraer y revisar de forma fiable a partir de ofertas y CV pegados en la aplicación. Si los identificadores no son válidos, el flujo de redacción debe detenerse para que se revisen.

### Extracción de requisitos y datos del CV

La [prueba de extracción](../experiments/evaluate_cv_source_extraction.py) usa texto ficticio en inglés, español y japonés, como el que se pegaría en la aplicación. La primera modalidad pide a Qwen que copie citas exactas. Con `--line-ids`, Qwen selecciona líneas numeradas. Con `--reviewed-headings`, se limita a clasificar requisitos de la oferta y los encabezados revisados del CV determinan a qué proyecto pertenece cada dato.

Al copiar las citas, el modelo omitió requisitos opcionales en inglés y japonés y agrupó tres datos distintos en español. Los identificadores conservaron los requisitos de las ofertas, pero Qwen asignó un resultado en español a otra empresa. Combinar los identificadores con encabezados revisados superó los tres casos. Las cifras del 76% y el 89% quedaron juntas y el 91% de la otra empresa se conservó por separado.

Application Studio ya incluye una pantalla opcional de revisión. Muestra las líneas originales junto a las clasificaciones sugeridas y conserva cada dato elegido bajo un encabezado revisado. Si se inicia una revisión, hay que confirmarla antes de copiar la instrucción de redacción. Por ahora, las sugerencias se cargan copiando y pegando. El siguiente paso consiste en conectar el modelo local y probar CV menos estructurados y ofertas que mezclan los requisitos con otros párrafos.

## Conecta tu IA

Empieza con un modelo local en la edición personal. Indica el tamaño antes de descargarlo. La redacción local se ejecuta en el ordenador sin llamadas de pago a una API. Mantén Copy AI prompt en todas las ediciones y ofrece las conexiones autorizadas con ChatGPT y Claude como opciones en Ajustes. Lodestar debe pedir las aclaraciones antes de generar el borrador. Antes de elegir un modelo, comprueba que conserva las cifras confirmadas y atribuye cada resultado al puesto correcto.

- **Disponible ahora.** Copy AI prompt prepara el texto en el navegador. Cada persona decide qué pegar en su herramienta de IA. La demo no hace llamadas a modelos.
- **Iniciar sesión con ChatGPT.** Evalúa el método oficial en la edición instalada. Mantén la conexión bajo el control del usuario y guarda los tokens en su equipo mediante el sistema admitido. Usa el plan solo para la persona que se ha identificado y conserva la revisión del borrador en Lodestar. Prueba la conexión, la desconexión, los planes no disponibles y el aviso antes de enviar datos del CV. [Guía de OpenAI](https://developers.openai.com/cookbook/articles/sign-in-with-chatgpt) · [Condiciones](https://openai.com/policies/sign-in-with-chatgpt-terms/)
- **Modelo local.** Evalúa un modelo Qwen pequeño de instrucciones con Ollama mediante una conexión local. Compara la calidad de las preguntas, la fidelidad a los datos verificados, los resultados en inglés y español, la velocidad y la memoria. Mantén el modelo como descarga opcional y revisa su licencia antes de distribuirlo. [Modelos Qwen](https://ollama.com/library/qwen3)
- **Prueba local.** Qwen3 4B Instruct tardó entre 1 y 3 segundos por caso ficticio en el Mac de pruebas. Preguntó por AutoCAD antes de redactar, mantuvo un resultado del 20% asociado a la empresa correcta y respetó un 80% corregido en español. Aun así añadió explicaciones sin verificar. Antes de incluirlo, prueba una redacción vinculada a los datos confirmados. Repite los casos con `python3 experiments/evaluate_local_cv.py`.
- **Conexión directa.** Revisa las condiciones y la política de uso de cada proveedor para el método de acceso y la facturación previstos. Utiliza un método de autorización admitido. Mantén las credenciales fuera de las páginas alojadas, el almacenamiento del navegador, los registros, las copias de seguridad y GitHub. OpenAI permite integrar su API en aplicaciones y restringe la transferencia de claves y el uso compartido o la reventa de cuentas. Antes de admitir claves aportadas por usuarios, revisa las condiciones de cada proveedor. [Condiciones de OpenAI](https://openai.com/policies/services-agreement/) · [Política de uso de OpenAI](https://openai.com/policies/usage-policies/) · [Condiciones de Anthropic](https://www.anthropic.com/legal/commercial-terms) · [Política de uso de Anthropic](https://www.anthropic.com/legal/aup)
- **Datos del CV.** Antes de generar un borrador, indica qué proveedor recibirá los datos y qué se enviará. Envía solo los requisitos del puesto y la experiencia verificada que hagan falta. Conserva los datos de contacto y el resto de los registros en el dispositivo. Antes de publicar, documenta la base jurídica, la conservación y el borrado, el papel de cada proveedor, los acuerdos aplicables y las garantías para las transferencias. El usuario revisa el resultado antes de usarlo. [RGPD, artículos 5, 6, 13, 28, 32 y 44](https://eur-lex.europa.eu/eli/reg/2016/679/oj)
- **Recargas opcionales.** Si se ofrecen, consistirán en paquetes de borradores de Lodestar sujetos a las condiciones del proveedor. Guarda las credenciales del proveedor en el servidor. Verifica los pagos, evita cobros y abonos duplicados y aplica límites por usuario y un límite de gasto total. Revisa la información al comprador, las devoluciones y los impuestos de los mercados previstos antes de aceptar pagos.

## Público y dispositivos previstos

Lodestar es gratuito y está pensado principalmente para personas de unos 35 a 50 años que usan el ordenador para trabajar con documentos durante su búsqueda de empleo. Publica una aplicación web local para macOS y Windows. Diseña primero para pantallas estrechas y aprovecha el espacio adicional en pantallas grandes. La primera versión no incluye una aplicación independiente para iPhone o Android ni se publica en tiendas de aplicaciones.

El primer inicio debe poder completarse sin comandos de terminal, una cuenta de desarrollador ni una cuenta de IA. Explica las dependencias en inglés y español, guía la configuración opcional de Ollama y Qwen y permite empezar a usar el programa sin IA local. Antes de publicar, comprueba el recorrido con una descarga limpia y una persona que use Lodestar por primera vez.

## Orden de trabajo · 3 de diciembre de 2026

1. **Diseño y flujo de candidaturas.** Termina la interfaz adaptable con fondo oscuro cálido, acciones principales en naranja e indicadores de foco claros. Facilita el paso de Oportunidades a Candidaturas, la revisión de documentos y la consulta del estado de cada envío. Comprueba el contraste y la navegación con teclado en pantallas grandes y pequeñas.
2. **Documentos multilingües basados en hechos.** Vincula cargos, herramientas, cifras y resultados con sus fuentes. Pregunta por contradicciones o datos que falten antes de redactar. Guarda las respuestas verificadas para reutilizarlas y permite omitir una afirmación. Ajusta el énfasis al puesto, incluida la diferencia entre gestión de producto y de proyectos. Separa el idioma de la interfaz del idioma de redacción y permite cambiarlo por candidatura. Completa la exportación en Word y PDF con texto seleccionable para distintos alfabetos. Verifica el límite de dos páginas, el orden del texto y la ausencia de duplicados.
3. **IA local como primera opción.** Compara Qwen, Ministral, DeepSeek y Gemma con los mismos casos ficticios en inglés, español y japonés. Prueba la primera integración en la edición personal con un sistema de ejecución local e indica el tamaño del modelo antes de descargarlo. Resuelve dudas en Lodestar antes de redactar y revisa las sugerencias con sus fuentes. Mantén la demo pública sin llamadas a modelos. Ofrece las conexiones autorizadas con ChatGPT y Claude en Ajustes, sujetas a la revisión de condiciones y privacidad. Conserva la opción de copiar el texto para otra IA.
4. **Empresas y relaciones con selección.** Mantén el índice por país y las preferencias de prioridad, seguimiento o exclusión. Actualiza las fuentes oficiales y los contactos profesionales publicados. Muestra cuándo se comprobaron y qué datos siguen sin verificar, incluido el patrocinio de visados. Prioriza ofertas verificadas de empresas prioritarias. Añade recordatorios y borradores para retomar el contacto con reclutadores anteriores. Valida el intercambio de documentos con selección antes de construir una API.
5. **Formularios y correo.** Abre el formulario oficial con el perfil correcto de autocompletado en Chrome y deja la subida de archivos y el envío en manos del usuario. Ofrece el correo desde su aplicación habitual, con los documentos aprobados juntos cuando el cliente lo permita. Verifica el permiso de envío de Gmail en producción y conserva una alternativa sin Google. Exige la aprobación previa y registra los estados con información verificable.
6. **Privacidad y publicación.** Separa la demo gratuita de los datos personales y de la infraestructura de pago. Usa avisos breves en ambos idiomas, opciones de exportación y borrado local, e información clara antes de enviar datos a un proveedor. Completa la documentación, las pruebas y la revisión en staging. Verifica el paquete para macOS y Windows una vez que esté lista la experiencia principal.

En el flujo de copiar y pegar se pueden cargar las preguntas de la IA. Hay que responder a cada una u omitir el dato antes de copiar la instrucción actualizada. Las respuestas confirmadas se pueden reutilizar. Hacer todo el intercambio dentro de Lodestar queda pendiente de la conexión con un modelo. Chrome en ordenador permite guardar un PDF con texto seleccionable para sistemas de escritura que la fuente integrada no admite. Quedan pendientes los adjuntos automáticos en esos casos y la comprobación en otros navegadores.

El iniciador local ya puede pedir a Qwen que sugiera qué líneas revisar. Una prueba con un ZIP recién extraído en macOS devolvió los identificadores esperados para un caso ficticio estructurado. En un caso escrito en párrafos, Qwen confundió contexto con requisitos y una sola línea no pudo representar un encabezado y un dato a la vez. Se mantienen la confirmación y la redacción mediante copiar y pegar. La revisión local ya comprueba cada requisito obligatorio confirmado y añade hasta tres preguntas. En la prueba del ZIP, preguntó por Datadog en alemán, citó ambas cifras en español, no preguntó cuando los datos en japonés eran suficientes y respetó una omisión en una segunda revisión. La pregunta en alemán añadió una comparación innecesaria. El siguiente paso es probar más formatos y conectar la redacción local a partir de los datos y las respuestas confirmados.

### Cómo conservar los datos aprobados al redactar en local

La [prueba de datos protegidos](../experiments/evaluate_cv_locked_facts.py) comparó dos opciones en francés, portugués y árabe. Sustituir un marcador por la frase aprobada conservó la reducción del 18% en la mediana del tiempo de espera en los nueve borradores. El texto generado alrededor añadió afirmaciones sin confirmar en los tres idiomas, como experiencia en proyectos complejos, liderazgo de equipos multidisciplinares y gestión de principio a fin. Conservar una frase no valida el resto del borrador.

Cuando Qwen solo pudo elegir identificadores de datos aprobados, seleccionó el dato pertinente en los tres casos ficticios. El prototipo insertó la frase tal como estaba. La siguiente integración local debe usar Qwen para ordenar datos aprobados y combinar esos datos con una estructura fija o con texto redactado por la persona candidata. Muestra cada dato y su fuente antes de guardar. Para redactar en otro idioma, revisa la traducción antes de aprobarla como dato.

La edición local ya ordena los datos elegidos por la persona candidata con Qwen. El navegador comprueba el orden y prepara el texto para copiar a partir de los datos seleccionados, sin reescribirlos. En la prueba del ZIP, el dato en francés sobre la implantación quedó primero. Quedan pendientes la redacción completa de los documentos y la integración de las respuestas revisadas.

### Inicio en el navegador y mantenimiento pendiente

La versión principal es la aplicación web descargable. El iniciador la abre en el navegador. El iniciador y Qwen se ejecutan en el mismo ordenador, por lo que no es necesario permitir el acceso desde una web externa. El iniciador actual usa Python, explica los pasos si falta y guía la configuración opcional de Ollama y Qwen. Simplifica el arranque y comprueba el recorrido completo en equipos limpios antes de publicar. La aplicación de búsqueda se ejecuta en local. La página de presentación se aloja por separado como Familiar de Kotodama.

La revisión técnica deja tres tareas pendientes. Haz explícitas las dependencias del navegador, automatiza las pruebas de los flujos principales en Chrome y actualiza la arquitectura y el inventario de dependencias al cambiar los paquetes. Completa las pruebas de acceso a la instalación privada y la revocación de Gmail antes de publicar.

## Último paso · Página de presentación de Lodestar

La página se diseña después del cambio de modelo previsto. Se publica como Familiar de Kotodama una vez superadas las pruebas de la descarga. Kotodama aloja la página de presentación. Cada persona descarga Lodestar y ejecuta su espacio de trabajo y, si quiere, Qwen en su ordenador.

- Ofrece dos acciones claras. **Probar la demo** abre un espacio interactivo en el navegador con datos ficticios, sin iniciar sesión, descargar archivos ni configurar la IA. Permite explorar el panel, el directorio de selección, las ofertas, la revisión de candidaturas y una vista previa del CV. Separa la demo de los espacios personales y deja fuera el envío real, las conexiones con proveedores y las llamadas a modelos. **Descargar Lodestar** abre el archivo verificado de la edición personal.
- Diseña una página cuidada y adaptable en inglés y español. Explica el recorrido de búsqueda con capturas de la versión probada y cuenta brevemente cómo se guardan los datos en local. Usa la paleta oscura y da prioridad al botón de descarga, la navegación con teclado y la lectura en móvil.
- Enlaza el botón directamente al archivo verificado. Usa GitHub Releases si cubre las necesidades de distribución. Indica la versión, los sistemas compatibles y los requisitos antes de descargar. Comprueba el enlace y el arranque en equipos limpios con Mac y Windows.
- Mide las descargas desde el servicio que entrega el archivo o mediante una ruta de descarga específica. Distingue las descargas del archivo de los clics en la página y explica qué se cuenta. Usa cifras agregadas sin recopilar currículos, espacios de trabajo ni exigir una cuenta para descargar.
- Comprueba la página publicada, ambos idiomas, la accesibilidad, las descargas y el recuento antes de anunciar el lanzamiento.

## Pruebas de seguridad

- Comprueba que sin iniciar sesión no se puede leer ni modificar información privada. Usa cuentas separadas y datos ficticios para comprobar la propiedad de los datos, las escrituras desde el mismo origen y las respuestas sin caché. Revisa la seguridad de la conexión de Gmail, el almacenamiento de los tokens y su revocación sin enviar correos reales.
- Comprueba que el iniciador personal responde solo en su dirección local, que las importaciones y exportaciones manejan entradas no fiables y que la extensión de Chrome pide solo los permisos necesarios.
- Revisa que los archivos publicados y el repositorio no contengan claves, CV, copias, registros ni otros datos privados. Comprueba las dependencias y las conexiones de la demo antes de publicar. Repite la revisión al incorporar proveedores, pagos o nuevos flujos de datos.

## Empresas objetivo

1. **Índice de empresas.** Guarda las empresas por país, con su actividad, el motivo por el que te interesan y su página de empleo. Añade el cargo, el correo profesional publicado, la fuente y la fecha de comprobación del contacto cuando estén disponibles. Marca cada empresa como prioritaria, en seguimiento o excluida. Las prioritarias aparecen primero. Las excluidas se omiten en las nuevas búsquedas y se conservan en el historial.
2. **Búsqueda y actualización programada.** Empieza por las páginas de empleo de las empresas y las fuentes compatibles. Consulta perfiles profesionales públicos e integraciones autorizadas para encontrar a la persona adecuada. Registra la fuente y la fecha de cada comprobación. Deja los cambios pendientes de revisión y conserva los datos anteriores si falla una fuente. Deja en blanco los datos de contacto sin verificar.
3. **Avisos de ofertas.** Da prioridad a las ofertas verificadas de empresas prioritarias. Conserva la fuente y las pruebas sobre patrocinio de visado de cada oferta. Prueba las coincidencias por país, las fuentes desactualizadas, los duplicados y la conservación de los cambios del usuario. Mantén opcionales las comprobaciones programadas y los avisos.

La primera entrega cubre el índice manual y el orden de las ofertas. Las actualizaciones automáticas dependen de las fuentes disponibles y de dónde se ejecuten las comprobaciones.

## Después de los hitos actuales · Interview Studio

Recruiters seguirá siendo un espacio para el contacto directo con profesionales de selección. El seguimiento de ofertas reúne vacantes de fuentes compatibles y permite revisarlas antes de pulsar **Prepare application**. LinkedIn, InfoJobs y otros portales forman parte del plan de búsqueda si permiten el acceso y se puede comprobar la fuente. Application Studio sirve para preparar el CV, la carta, el correo o el paso al formulario de la empresa. El seguimiento conserva la fecha de envío y la actividad de la candidatura.

El panel ya muestra las ofertas abiertas guardadas, las candidaturas enviadas, las que llegaron a entrevista, las ofertas de contratación y los contactos de selección. Queda por añadir las respuestas vinculadas a candidaturas y las rondas de entrevista por separado.

1. **Mide el avance de las candidaturas.** Registra el envío, la respuesta de la persona candidata, la respuesta de la empresa o del contacto de selección y la confirmación de una entrevista. Cuenta las candidaturas únicas por etapa. Separa las cifras de contacto con selección. Una segunda ronda añade una entrevista sin duplicar la candidatura.
2. **Pasa a la entrevista.** Crea una entrevista vinculada a la oferta y a los documentos revisados desde la candidatura. Conserva el historial. Cada ronda tiene su fecha, estado, formato, notas y seguimiento. Distingue las entrevistas realizadas, las previstas y las candidaturas que llegaron a entrevista.
3. **Prepara la entrevista en local.** Usa la oferta, la experiencia confirmada y la ronda para sugerir preguntas probables y temas que conviene preparar. Por ejemplo, para un puesto de PMO pueden ser el seguimiento de dependencias, la gobernanza y los informes si los pide la oferta. Sugiere ejemplos de la trayectoria y señala los datos por confirmar. El idioma de las preguntas se elige aparte del idioma de la interfaz, que seguirá en inglés o español.
4. **Practica en la plataforma del proveedor.** Ofrece un resumen editable que se pueda copiar a un asistente compatible. Si se añade una conexión, debe ser opcional y pedir aprobación tras mostrar exactamente qué se compartirá. La práctica por voz se hace en la plataforma del proveedor. La grabación, las transcripciones y la conexión quedan fuera de la primera versión de Interview Studio.

Comprueba que se conserva el vínculo con la candidatura, que pulsar dos veces no duplica una ronda, que los recuentos se basan en la actividad registrada y que cada entrevista tiene su propia preparación. Usa casos ficticios en la demo.
