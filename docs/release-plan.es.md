# Plan de publicación de Lodestar

[English · detalle de fases y calendario](release-plan.md)

La demo de portafolio se alojará en Kotodama con datos ficticios. Guarda cambios durante un máximo de siete días en el mismo navegador. La edición personal se publicará como descarga de GitHub, arrancará con un espacio vacío y funcionará en el ordenador de cada persona. El repositorio mantiene un código común para ambas versiones.

1. **Establecer la base.** Documentar la arquitectura y añadir pruebas de los flujos existentes y comprobaciones en GitHub.
2. **Separar responsabilidades.** Independizar las reglas de búsqueda, revisión, almacenamiento, aprobación y exportación de los controles de la interfaz. Conservar los datos guardados y cubrir las refactorizaciones con pruebas.
3. **Mejorar la experiencia.** Completar los flujos principales en español e inglés. Revisar la interfaz en ordenador y móvil, la navegación por teclado y los mensajes de error.
4. **Preparar la instalación y el alojamiento.** Verificar que la descarga se pueda abrir e instalar en macOS y Windows y que el espacio local se conserve. Probar en local el empaquetado y las cabeceras del Familiar.
5. **Verificar la versión candidata.** Revisar búsqueda, visados y fuentes, aprobaciones, vista previa y exportación del CV, restauración de copias, caducidad de la demo, accesibilidad y ausencia de datos privados en los archivos publicados. Documentar cómo volver a la versión anterior.
6. **Publicar.** Revisar la integración de `staging` en `main`, comprobar la revisión servida por Kotodama y publicar la descarga personal verificada. Compartir la demo una vez confirmados ambos recorridos.

El inventario bilingüe de dependencias registra los plazos de soporte. La revisión de privacidad documentará el almacenamiento, las copias de seguridad, las solicitudes externas, los registros del alojamiento y las obligaciones aplicables. El escáner de Greenhouse se verificará por separado frente a la política de alojamiento del Familiar.

**Estado.** Las pruebas iniciales, la separación del almacenamiento y las comprobaciones de mantenimiento están en ramas de revisión. Quedan pendientes las comprobaciones de GitHub, las pruebas en navegador y la verificación de instalación y despliegue. La estimación inicial es de 12 a 15 días laborables, sujeta al acceso a los entornos y a los resultados de las pruebas.

## Avance · 2 de diciembre de 2026

- La vista previa alojada consultó en Chrome la fuente de Ashby de Hiya. Las empresas prioritarias se pueden consultar en grupo y se puede activar una comprobación diaria mientras Lodestar está abierto. Si una fuente falla, se conserva su resultado anterior. Queda pendiente la comprobación con Lodestar cerrado.
- El ZIP de uso personal arrancó en una carpeta recién descomprimida. Incluye iniciadores para macOS y Windows y requiere Python 3.
- La rama de integración reúne el aviso de privacidad, la restauración de copias, la búsqueda por empresa y el ZIP. Antes de publicar quedan las comprobaciones de GitHub, el arranque en equipos limpios con macOS y Windows y las pruebas de navegador.

## Empresas objetivo

1. **Índice de empresas.** Guarda las empresas por país, con su actividad, el motivo por el que te interesan y su página de empleo. Añade el cargo, el correo profesional publicado, la fuente y la fecha de comprobación del contacto cuando estén disponibles. Marca cada empresa como prioritaria, en seguimiento o excluida. Las prioritarias aparecen primero. Las excluidas se omiten en las nuevas búsquedas y se conservan en el historial.
2. **Búsqueda y actualización programada.** Empieza por las páginas de empleo de las empresas y las fuentes compatibles. Consulta perfiles profesionales públicos e integraciones autorizadas para encontrar a la persona adecuada. Registra la fuente y la fecha de cada comprobación. Deja los cambios pendientes de revisión y conserva los datos anteriores si falla una fuente. Deja en blanco los datos de contacto sin verificar.
3. **Avisos de ofertas.** Da prioridad a las ofertas verificadas de empresas prioritarias. Conserva la fuente y las pruebas sobre patrocinio de visado de cada oferta. Prueba las coincidencias por país, las fuentes desactualizadas, los duplicados y la conservación de los cambios del usuario. Mantén opcionales las comprobaciones programadas y los avisos.

La primera entrega cubre el índice manual y el orden de las ofertas. Las actualizaciones automáticas dependen de las fuentes disponibles y de dónde se ejecuten las comprobaciones.
