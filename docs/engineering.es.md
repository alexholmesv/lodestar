# Normas de ingeniería

Estas normas se aplican a todo el Familiar, incluida la aplicación, la extensión de Chrome, los scripts de compilación y las pruebas. El proyecto forma parte del portafolio y demuestra tanto el funcionamiento de la aplicación como la capacidad de Kotodama para alojarla. [English](../AGENTS.md)

## Escribir código legible

- Escribe la implementación más sencilla que exprese con claridad el comportamiento. Usa nombres descriptivos, entradas y salidas explícitas, y módulos pequeños con una responsabilidad clara. Prefiere un flujo de control directo y patrones conocidos.
- Separa la interfaz y los eventos del navegador de las reglas de búsqueda, revisión, aprobación y exportación. Mantén el almacenamiento y el acceso a la red en módulos bien delimitados. Usa funciones puras para las decisiones que se puedan probar sin navegador.
- Reutiliza el código existente cuando cumpla la misma función. Elimina el código sin uso y unifica duplicaciones reales. Introduce abstracciones y dependencias cuando simplifiquen un problema concreto. Conserva el comportamiento y los datos guardados durante las refactorizaciones.
- Procura que el código que modifiques resulte más fácil de seguir. Haz refactorizaciones acotadas y fáciles de revisar. Explica y prueba cualquier cambio de comportamiento intencionado.

- Indica al principio de cada módulo qué hace y de qué depende. Explica la finalidad de cada función y cada controlador de eventos. Incluye sus entradas, resultado, llamadas relevantes, gestión de errores y efectos sobre datos guardados o servicios externos cuando corresponda. Aclara por qué existen los bloques cuya intención pueda resultar difícil de entender.

## Documentar el comportamiento y las decisiones

- Documenta la responsabilidad de cada módulo y, cuando importe para quien lo utilice, las entradas, salidas, efectos secundarios y comportamiento ante errores de sus interfaces públicas.
- Añade comentarios junto a la lógica que requiera contexto, las condiciones que siempre deben cumplirse, los requisitos de compatibilidad y los límites de seguridad. Explica el motivo. Usa nombres y estructuras claros para las operaciones rutinarias.
- Mantén actualizadas en español e inglés las instrucciones de instalación, uso, pruebas y publicación. Registra las decisiones que afecten a la arquitectura, incluidos los requisitos y límites del alojamiento como Familiar.

## Revisar el tamaño y las dependencias

- Mantén los archivos propios de JavaScript, HTML, CSS y JSON de la aplicación, la extensión y las pruebas en un máximo de 600 líneas. Divide por responsabilidades antes de llegar al límite. Mantén legibles el marcado y el flujo de control en cada línea.
- Actualiza el [inventario de dependencias](dependencies.es.md) al añadir o cambiar un entorno de ejecución, paquete, integración o acción de CI. Revisa el soporte y las alternativas para los próximos 12 meses.

## Revisar antes de cada commit

- Lee el diff preparado y sigue el recorrido que cambia. Revisa las responsabilidades de los módulos, el propósito de las funciones y los efectos sobre datos, compatibilidad o seguridad. Simplifica el flujo de control y elimina lógica repetida en la zona modificada.
- Ejecuta `node scripts/check.mjs --staged`. Comprueba espacios, detecta archivos parcialmente preparados y ejecuta las mismas pruebas de sintaxis y regresión que CI. La claridad y los comentarios se revisan leyendo el diff y los puntos desde los que se llama al código.
- Comprueba el flujo habitual. Usa un navegador real si cambian los controles, el foco, el diseño o la carga de scripts. Ejecuta `python3 -B packaging/check.py` si cambian el iniciador, la instalación, el almacenamiento o el paquete. Registra el resultado en el commit o PR.

## Probar y revisar antes de publicar

- Prueba el comportamiento modificado y añade pruebas de regresión para los errores que corrijas. Cubre el flujo habitual y los casos límite pertinentes. Usa datos ficticios y simula los servicios externos en las pruebas automatizadas.
- En cada PR, resume el cambio, por qué hace falta, cómo comprobarlo y si afecta a los datos guardados, la accesibilidad o el despliegue. Antes de integrarlo, exige que pasen las comprobaciones configuradas y revisa la claridad, la corrección y la documentación del cambio.
- Trabaja en ramas acotadas con destino a `staging`. Prueba la versión candidata de `staging` en CI y en local. Promueve los cambios a producción mediante una revisión de `staging → main`. Verifica el Familiar en producción y registra la revisión publicada y los pasos para volver a la versión anterior.
- Mantén los datos privados y las credenciales fuera del repositorio y de los archivos de publicación. El Familiar debe ser independiente de las bases de datos de cada cliente y de los módulos de las Vessels. Conserva el aislamiento del alojamiento. Revisa y prueba por separado cualquier cambio en Kotodama.
