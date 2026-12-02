# Job Hunt Autofill para Chrome

[English](README.md) · Español

La extensión rellena los campos de contacto que selecciones después de revisar las coincidencias con el formulario.

## Instalación

1. Clona o descarga este repositorio. Si lo has descargado en formato ZIP, descomprímelo.
2. En Chrome para ordenador, abre `chrome://extensions` y activa el **Modo de desarrollador**.
3. Selecciona **Cargar descomprimida** (o **Load unpacked** si usas Chrome en inglés) y elige esta carpeta `chrome-helper`, que contiene `manifest.json`.
4. Abre el menú **Extensiones** de Chrome y busca **Job Hunt Autofill**.

## Rellenar un formulario de candidatura

Tras aprobar una candidatura en Lodestar, pulsa **Open form & copy autofill profile** para abrir el formulario y copiar el perfil en un solo paso.

1. En Lodestar, aprueba el CV y la carta de presentación y selecciona **Copy autofill profile**. Si la agencia recibe candidaturas mediante un formulario, pulsa **Open recruiter site** y descarga los documentos aprobados desde el mismo panel.
2. Abre el formulario HTTPS al que va dirigida la candidatura. El perfil está vinculado al origen exacto del sitio.
3. Abre **Job Hunt Autofill** en la pestaña del formulario, pega el perfil y selecciona **Find matching fields** para buscar coincidencias.
4. Revisa los campos que propone la extensión, elige los que quieras rellenar y pulsa **Fill selected fields**.
5. Revisa el formulario, adjunta los documentos aprobados y envía la candidatura en el sitio de la empresa.

La extensión actúa en la pestaña activa cuando la abres. Rellena los campos de contacto vacíos que reconoce y conserva las respuestas existentes. La carga de archivos, los campos de contraseña, las preguntas de selección, los formularios de terceros incrustados y el envío se gestionan manualmente. Al cerrar la ventana de la extensión, se descarta el perfil pegado.
