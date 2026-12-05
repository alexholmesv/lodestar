# Cómo protege Lodestar tus datos

[English](security.md) · [Guía de uso](user-guide.es.md) · [Arquitectura](architecture.es.md)

Una búsqueda de empleo puede incluir tus datos de contacto, tu trayectoria y mensajes privados. Un fallo podría exponer esa información, sobrescribir tu trabajo o enviar el CV equivocado. Las pruebas de seguridad comprueban que las protecciones siguen funcionando si faltan datos, si una acción falla o si alguien usa la aplicación de una forma imprevista.

## Qué se queda en el navegador y qué sale de él

| Acción | A dónde van los datos |
| --- | --- |
| Guardar el perfil, las candidaturas y los borradores | La demo pública guarda una copia temporal en el navegador que caduca a los siete días. La edición instalada guarda tu espacio de trabajo en una base de datos SQLite en tu ordenador. |
| Exportar el espacio de trabajo, un CV o un borrador de correo | El navegador descarga un archivo. Quien reciba una copia podrá leer su contenido. |
| Abrir un enlace de búsqueda o consultar las ofertas de una empresa | El portal de búsqueda recibe los términos incluidos en el enlace. Al consultar un tablón, el navegador solicita las ofertas públicas a Greenhouse o Ashby y Lodestar filtra los resultados. Esos servicios reciben la solicitud del navegador. |
| Usar la extensión de Chrome | La extensión usa el perfil que pegas. Los datos se introducen en los campos que elijas del formulario previsto. La web puede leerlos en cuanto se rellenan. |
| Pedir sugerencias a Qwen local | Al pulsar el botón, el iniciador envía la oferta y el fragmento del CV a Ollama en tu propio equipo. El iniciador acepta estas solicitudes desde su propia dirección local y no guarda la respuesta en caché. |
| Importar un CV para autocompletar formularios | El iniciador personal extrae el texto en tu ordenador y lo envía al proceso local de Ollama. El archivo se procesa en memoria. Confirma la revisión y guarda para conservar el texto y los datos revisados en tu espacio local. La extensión de Chrome solo recibe los datos que decidas copiar en el perfil de autocompletado. |
| Importar datos de LinkedIn | El iniciador personal lee los CSV de candidatura compatibles y extrae solo los campos reconocidos. Quedan fuera las direcciones completas, las fechas de nacimiento, los números de credenciales, los mensajes y los contactos. Los archivos se procesan en memoria y se guardan los datos que revises y confirmes. La importación funciona sin iniciar sesión en LinkedIn y sin IA. |
| Usar tu propia IA | Lodestar prepara la instrucción en tu navegador. La herramienta de IA recibe el texto que decidas pegar. |
| Usar el espacio privado | El espacio privado sincroniza las candidaturas con su servidor. Las consultas de respuestas en Gmail y Outlook se ejecutan desde tu navegador. Las fechas importadas y los vínculos a conversaciones de Outlook se quedan en ese navegador y quedan fuera de la sincronización y de las copias del espacio. Tu proveedor de correo recibe las solicitudes de acceso y consulta que inicies. |

La edición instalada solo escucha conexiones desde tu ordenador. El sistema operativo controla el acceso al archivo de la base de datos y a sus copias. Un servidor entrega los archivos de la demo al navegador. Los registros del alojamiento y cualquier integración adicional forman parte de la revisión de privacidad previa a la publicación.

## Qué comprueban las pruebas y por qué

| Protección | Cómo se comprueba |
| --- | --- |
| La demo y la búsqueda personal se mantienen separadas. | Las pruebas comprueban que un espacio personal empieza vacío, que los datos locales se conservan y que los de la demo caducan. |
| Una copia de seguridad defectuosa no puede borrar tu trabajo. | Las pruebas de restauración simulan archivos inválidos y fallos al guardar. Comprueban que se conserva el espacio anterior y que los borradores restaurados necesitan una nueva aprobación. |
| Un borrador editado requiere una nueva revisión. | Las pruebas de candidaturas y exportación verifican las reglas de aprobación, la dirección del formulario y que el correo incluye el PDF adjunto. |
| La extensión solo rellena los campos elegidos en la web prevista. | La extensión pide acceso temporal a la pestaña activa y permiso para rellenar el formulario. Las pruebas comprueban la selección de campos y que se vuelva a verificar la dirección justo antes de rellenarlos, por si la pestaña ha cambiado. |
| El sistema de arranque sirve los archivos en tu propio ordenador. | La prueba del paquete abre Lodestar en una dirección local y comprueba que rechaza nombres de servidor inesperados e impide listar el contenido de las carpetas. |
| El espacio privado requiere iniciar sesión. | Una comprobación sin iniciar sesión devolvió HTTP 401 al consultar el espacio de trabajo, la búsqueda de ofertas y la configuración de Gmail. La prueba con dos cuentas sigue pendiente para comprobar que una cuenta no pueda acceder a los datos de otra. |

## Cómo ejecutar las pruebas

Desde la carpeta principal del repositorio, ejecuta `node --test` con Node.js 24 para comprobar las reglas de la aplicación y la extensión con datos ficticios. Ejecuta `python3 -B packaging/check.py` con Python 3 para generar y probar el paquete en tu ordenador. Esta prueba necesita un puerto local. GitHub Actions ejecuta las comprobaciones del repositorio. Los comandos están en el [flujo de CI](../.github/workflows/checks.yml).

Las pruebas automáticas cubren comportamientos que se pueden repetir. Usa un navegador real para revisar la interfaz en móviles, la navegación con el teclado, las descargas y la extensión instalada. Comprueba la instalación y la reapertura en macOS y Windows. Usa cuentas de prueba y datos ficticios si la comprobación afecta a Gmail o al espacio privado.

## Antes de publicar

Completa la prueba de acceso con dos cuentas y revisa cómo la instalación privada recibe la respuesta de Gmail tras iniciar sesión, guarda las credenciales de acceso y desconecta la cuenta. Comprueba que el ZIP público y el repositorio estén libres de secretos y datos personales. Revisa las dependencias, las conexiones de la demo, los registros del alojamiento y el aviso de privacidad. Deja constancia de la versión y los resultados de la revisión. [Plan de publicación](release-plan.es.md) · [Inventario de dependencias](dependencies.es.md)
