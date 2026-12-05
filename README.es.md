# Lodestar

[English](README.md) · Español

[Presentación para el portafolio](docs/portfolio.es.md) · [Guía de uso](docs/user-guide.es.md) · [Seguridad y privacidad](docs/security.es.md)

Lodestar reúne el contacto con reclutadores, la revisión de ofertas y la preparación de candidaturas en un mismo espacio. Elige el puesto que buscas, organiza el seguimiento y revisa cada candidatura antes de enviarla.

Organizar bien una búsqueda de empleo debería estar al alcance de cualquiera. Lodestar está pensado para usarse gratis y cuenta con una edición personal que puedes ejecutar en tu propio ordenador. Puedes probar la demo pública con datos de ejemplo o empezar tu propia búsqueda. Puedes usar las funciones principales sin claves de API y sin configurar una base de datos.

**Tu espacio de trabajo se guarda en tu ordenador.** La edición instalada guarda tu perfil, tus candidaturas y tus borradores en una base de datos SQLite local. Tú decides qué enviar, presentar o exportar.

## Usa tu propia IA

En **Application Studio**, introduce el puesto y la descripción de la oferta. Abre **Use your own AI**, añade los logros que hayas verificado y quieras compartir y pulsa **Copy AI prompt**. Pega el texto en tu herramienta de IA y responde a las preguntas que surjan antes de pedir el borrador. Revisa el resultado con tu CV original a mano.

En la configuración, abre **¿Dónde y en qué idiomas?** para guardar tus regiones e idiomas habituales. En **Application Studio** puedes ajustar los idiomas del CV, la carta y el mensaje para cada solicitud a la IA. Las plantillas integradas siguen disponibles en inglés y español. Para los sistemas de escritura que la fuente del PDF integrado no admite, usa **Print or save PDF** en la vista previa o descarga la versión en Word.

Lodestar prepara el texto en tu navegador. El proveedor de IA solo recibe lo que decidas pegar.

**Próximamente en el plan: Conecta tu IA.** La edición personal empezará con IA local. El modelo estará en Ajustes, donde también se podrá elegir una conexión compatible con ChatGPT o Claude cuando esté disponible. Ya puedes copiar el texto para usarlo en tu herramienta de IA. Si añadimos la conexión, Lodestar te indicará qué datos envía, qué proveedor los recibe y a qué cuenta se cobra el uso. [Requisitos de publicación](docs/release-plan.es.md#conecta-tu-ia)

## Revisar el proyecto

[Arquitectura](docs/architecture.es.md) · [Pruebas automatizadas](tests/) · [Dependencias y soporte](docs/dependencies.es.md) · [Plan y estado de publicación](docs/release-plan.es.md)

## Demo y uso personal

Lodestar es una aplicación web descargable. El ZIP de cada versión se publicará en GitHub Releases. Se ejecuta en el navegador de tu ordenador y permite elegir entre datos ficticios y tu propio espacio local. Hasta que se publique una versión, puedes ejecutar el repositorio con los pasos de abajo.

## Abrir el ZIP de uso personal

Descomprime el ZIP antes de abrir Lodestar. En la carpeta descomprimida, haz doble clic en **Open Lodestar.command** en Mac o en **Open Lodestar.cmd** en Windows. El iniciador abre la aplicación en el navegador. Deja abierta la ventana del iniciador mientras uses Lodestar. Si te pide Python, instala [Python 3](https://www.python.org/downloads/) y vuelve a intentarlo.

Si hace falta configurar algo, Lodestar comprueba qué está instalado, explica cómo instalar Python u Ollama y descarga el modelo opcional cuando pulses **Descargar modelo de IA**. Puedes continuar sin IA local y volver desde **Configurar IA local**.

El iniciador guarda el espacio de trabajo en SQLite, en la carpeta de datos de tu usuario. Safari y Chrome pueden abrir el mismo espacio en este ordenador al elegir la misma modalidad. Usa **Export backup** antes de borrar los datos del navegador o cambiar de ordenador.

#### Actualizar una copia instalada

Abre Lodestar y pulsa **Export backup** para guardar una copia. Espera a que aparezca el aviso de guardado y cierra Lodestar y la ventana del iniciador. Descomprime la nueva versión en otra carpeta y ábrela con el mismo iniciador que usabas antes. Elige la misma modalidad de trabajo. Tus candidaturas, contactos, borradores y aprobaciones se recuperan de la misma base de datos SQLite. Guarda la copia de seguridad en un lugar privado.

En Mac, la base de datos está en `~/Library/Application Support/Lodestar/`. En Windows, está en `%LOCALAPPDATA%\Lodestar\`. Puedes borrar la carpeta antigua del programa después de comprobar tu espacio en la nueva copia. Conserva la carpeta de datos para mantener tus registros. La demo web y el espacio instalado se guardan por separado.

Para generar el ZIP, ejecuta `python3 packaging/build.py dist/Lodestar.zip`. Compruébalo con `python3 packaging/check.py`.

## Ejecutar en local

La aplicación se abre en el navegador. La configuración actual utiliza Python para iniciarla en tu ordenador. Puedes descargar los archivos sin cuenta de GitHub y sin instalar Git.

1. Abre el [repositorio de Lodestar](https://github.com/alexholmesv/job-hunt-portfolio), pulsa el botón verde **Code** y elige **Download ZIP**.
2. Abre **Descargas** y descomprime el ZIP. En Mac, haz doble clic en el archivo. En Windows, haz clic con el botón derecho y selecciona **Extraer todo**. Abre la carpeta extraída que contiene `README.md` y la carpeta `client`.
3. Sigue los pasos para tu ordenador.

### macOS

1. Abre **Terminal** desde Spotlight. Escribe `cd` y deja un espacio. Arrastra la carpeta extraída desde Finder a Terminal y pulsa **Intro**. Así indicas dónde están los archivos.
2. Pega el siguiente comando y pulsa **Intro**.

   ```sh
   python3 -m http.server 8000 --bind 127.0.0.1
   ```

### Windows

1. Abre la carpeta extraída en el Explorador de archivos. Haz clic en la barra de direcciones, escribe `cmd` y pulsa **Intro**. Se abrirá el Símbolo del sistema en esa carpeta.
2. Pega el siguiente comando y pulsa **Intro**.

   ```bat
   py -3 -m http.server 8000 --bind 127.0.0.1
   ```

### Abrir la aplicación y conservar tu trabajo

Abre [http://localhost:8000](http://localhost:8000) en Chrome y deja abierta la ventana de Terminal o del Símbolo del sistema mientras usas la aplicación. La pantalla de bienvenida está disponible en español e inglés. El espacio de trabajo está en inglés.

Para detener la aplicación, vuelve a esa ventana y pulsa **Ctrl+C**. Para abrirla otro día, repite el comando de inicio y abre la misma dirección con el mismo perfil del navegador. Los datos se guardan en ese navegador. Pulsa **Export backup** para exportar una copia antes de borrar los datos del navegador o cambiar de ordenador.

Si el comando indica que falta Python, instala [Python 3](https://www.python.org/downloads/), vuelve a abrir Terminal o el Símbolo del sistema e inténtalo otra vez. Si el navegador muestra una lista de archivos o un error 404, comprueba que has iniciado la aplicación desde la carpeta que contiene `client`.

En **Target companies**, añade la URL pública de Greenhouse o Ashby de una empresa. **Check careers feed** muestra las ofertas que coinciden con tu búsqueda y registra la última consulta completada. Revisa la oferta y la información sobre patrocinio de visado antes de guardarla.

Pulsa **Check priority companies** para buscar ofertas entre tus empresas prioritarias. También puedes activar una consulta diaria mientras Lodestar está abierto. El navegador conserva los últimos resultados aunque falle una fuente.

Para restaurar una copia, abre el mismo modo de trabajo y selecciona el archivo en **CV library**. Lodestar valida la copia antes de sustituir tu espacio. Los borradores importados conservan su texto y requieren una nueva aprobación.

## Configurar tu búsqueda

En la pantalla de bienvenida, indica el puesto que buscas o elige **Probar con datos de ejemplo**. Tu espacio personal empieza vacío. Para preparar una candidatura, abre **CV library** y guarda tu perfil. Los borradores se crean con la experiencia y los datos de contacto de ese perfil.

Abre **Opportunities → Job search profile**. Indica el puesto que buscas y, si quieres, añade títulos alternativos, palabras clave y una ubicación para los enlaces de búsqueda. La gestión de proyectos tecnológicos es el ejemplo inicial.

Al guardar, se actualizan los enlaces de búsqueda en LinkedIn y en la web, el filtro de portales de Greenhouse y las notas de coincidencia de las ofertas guardadas. El filtro acepta cualquiera de los títulos y, si indicas palabras clave, exige que al menos una aparezca en el título o la descripción. La ubicación se utiliza en los enlaces de búsqueda. Las preferencias se guardan en el navegador y se incluyen en las copias de seguridad.

## Probar una candidatura

1. En **Applications**, despliega la oferta de ejemplo. Revisa su procedencia y las notas sobre autorización de trabajo. Después, aprueba la oferta.
2. Selecciona **Review CV and cover letter**. Edita los documentos, abre la vista previa del CV en PDF y aprueba cada uno. Si modificas un documento ya aprobado, deberás aprobarlo de nuevo.
3. Vuelve a **Applications** y selecciona **Apply**. Puedes descargar el CV en PDF o Word, descargar la carta de presentación o copiar el perfil para autocompletar formularios. El enlace de la empresa de ejemplo apunta a `example.com`.
4. En **Recruiters**, abre un borrador y revisa el correo, la carta de presentación y el CV. Aprueba los tres para exportar un borrador `.eml` con los archivos adjuntos. Cambia el estado a **Contacted** (contactado) o **Replied** (ha respondido) para ver cómo se marca el contacto.

## Funciones de la demo

| Área | Funcionamiento |
| --- | --- |
| Seguimiento de reclutadores | Busca y filtra contactos por mercado, registra el estado de cada conversación e identifica de un vistazo a quién has contactado. |
| Revisión de ofertas | Registra una fuente oficial y las pruebas de que la empresa patrocina visados. La aplicación indica si la oferta coincide con tu búsqueda y señala los datos que faltan o el lenguaje sospechoso. Estas comprobaciones no permiten saber si la empresa sigue contratando. |
| Preparación de candidaturas | Edita y aprueba cada versión de los documentos. Los cambios en el destinatario, el asunto o el contenido afectan a la aprobación. |
| Exportación del CV | Previsualiza y exporta un PDF de hasta dos páginas con texto seleccionable. La vista previa y el PDF usan la misma paginación y muestran la formación y las competencias en el mismo orden de lectura que el resto del CV. El CV ficticio indica la autorización de trabajo según el mercado. |
| Extensión de Chrome | Revisa los campos de contacto vacíos que la extensión reconoce y elige cuáles rellenar en el sitio de la candidatura. |
| Almacenamiento | Guarda los cambios en el navegador y exporta o restaura una copia de seguridad en JSON. |

## Estructura del proyecto

- [client/](client/) contiene la interfaz adaptable y la lógica de la aplicación en HTML, CSS y JavaScript.
- [client/cv-pdf.js](client/cv-pdf.js) pagina y genera el CV en PDF.
- [client/mail-format.js](client/mail-format.js) comprueba los documentos y genera los archivos de Word y los borradores de correo.
- [chrome-helper/](chrome-helper/) contiene la extensión opcional, basada en Manifest V3, y su [guía de instalación y uso en español](chrome-helper/README.es.md).

La demo pública funciona en local, dentro de un perfil del navegador. Permite exportar un borrador de correo y abrir el formulario verificado para enviar la candidatura manualmente. La conexión con Gmail, la sincronización entre dispositivos mediante una base de datos y la búsqueda programada forman parte del despliegue privado.

## Ingeniería y privacidad

Abre **About** en la demo para conocer el proyecto. La demo alojada conserva los cambios en el mismo navegador durante un máximo de 7 días. Si recargas la página durante ese plazo, se recupera el espacio de trabajo. En la primera visita después de que venza el plazo, la aplicación borra la copia caducada y vuelve a empezar. Cuando abres la edición personal con el iniciador, Lodestar guarda tu espacio de trabajo en SQLite en tu ordenador. Puedes trasladarlo a otro navegador u ordenador exportando y restaurando una copia de seguridad. Guarda las copias en un lugar privado. Las consultas a portales de empleo se conectan con sitios externos cuando las utilizas.

Antes de publicar, la revisión comprobará la compatibilidad de las copias de seguridad, la coherencia de los datos y la separación entre la demo ficticia y la edición personal. Se documentará qué datos trata cada edición, las solicitudes a servicios externos, los registros del alojamiento y las obligaciones de privacidad aplicables. [Texto del RGPD](https://eur-lex.europa.eu/eli/reg/2016/679/oj?locale=es)

## Comprobaciones

Con Node.js 24 instalado, ejecuta `node --test` desde la carpeta principal del repositorio. Las pruebas cubren la aprobación de candidaturas, la exportación de PDF y correo, las coincidencias de búsqueda y la caducidad de los datos de la demo. GitHub Actions también comprueba la sintaxis de JavaScript. Estas pruebas simulan el DOM. El diseño en pantalla y la instalación se verifican por separado.

## Contribuir

Consulta las [normas de ingeniería](docs/engineering.es.md) antes de modificar la aplicación o publicar una versión.

Consulta el [inventario de dependencias](docs/dependencies.es.md) para conocer los entornos, las integraciones y sus plazos de soporte.
