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
