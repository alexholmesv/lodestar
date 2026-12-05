'use strict';

// Describe the current edition without treating a development browser as a SQLite installation.
function workspacePrivacyCopy() {
 const installed=!hostedDemo&&typeof workspaceDiskWriter==='function';
 if(previewSetup?.profile.locale==='es')return {
  title:'Centro de privacidad',close:'Cerrar',details:'Información de privacidad',
  intro:'Aquí puedes comprobar dónde se guardan tus datos y qué se comparte cuando usas Lodestar.',
  sections:[
   ['storage','Dónde se guarda tu espacio',hostedDemo?
    'La demo guarda los datos en este navegador durante un máximo de siete días. El sitio aloja la demo, y tu espacio se guarda en tu navegador. Usa datos ficticios para probarla.':
    installed?
    'Tu perfil, tus candidaturas, tus borradores y tus notas se guardan en una base de datos SQLite en este ordenador. El iniciador solo acepta conexiones desde este equipo.':
    'Esta copia guarda el espacio de trabajo en el navegador. Si abres la edición instalada con su iniciador, Lodestar guarda el espacio en SQLite en tu ordenador.'],
   ['imports','CV y archivo de LinkedIn','Lodestar abre los archivos en tu ordenador. La revisión del CV puede usar la IA local. Al importar el archivo de LinkedIn, Lodestar usa el archivo que eliges. Tú revisas los datos antes de guardarlos.'],
   ['ai','IA y dictado','La IA local procesa el texto en tu ordenador. El dictado integrado usa el reconocimiento de voz en tu dispositivo cuando está disponible. Si copias texto en otra herramienta de IA o usas el dictado del sistema, ese servicio aplica sus propias reglas de privacidad.'],
   ['sharing','Correo, formularios y búsquedas','Descargar un borrador de correo crea un archivo en tu ordenador. Al enviarlo, tu proveedor y la persona destinataria reciben el mensaje y los adjuntos. Los sitios de búsqueda reciben las consultas que abres. Si usas la extensión de Chrome, la web de la empresa recibe los campos que eliges rellenar.'],
   ['backups','Copias y borrado',hostedDemo?
    'Una exportación crea un archivo que puedes compartir o borrar. Para eliminar el espacio de la demo, borra los datos de este sitio en el navegador. Las descargas se borran aparte.':
    'Una exportación crea un archivo que puedes compartir o borrar. Borrar los datos del navegador no elimina la base de datos SQLite. Para eliminar el espacio instalado, cierra Lodestar y borra su base de datos local. Las copias exportadas se borran aparte.']
  ]
 };
 return {
  title:'Privacy center',close:'Close',details:'Privacy info',
  intro:'See where your data lives and what is shared when you use Lodestar.',
  sections:[
   ['storage','Where your workspace lives',hostedDemo?
    'The demo keeps your workspace in this browser for up to seven days. The site hosts the demo and your browser stores your workspace. Use fictional details to try it.':
    installed?
    'Your profile, applications, drafts and notes are stored in a SQLite database on this computer. The launcher accepts connections from this computer only.':
    'This copy stores your workspace in the browser. When you open the installed edition with its launcher, Lodestar saves your workspace in SQLite on your computer.'],
   ['imports','CV and LinkedIn imports','Lodestar opens the files on your computer. CV review can use local AI. For LinkedIn, Lodestar reads the export you choose. You review the details before saving them.'],
   ['ai','AI and dictation','Local AI processes text on your computer. Built-in dictation uses on-device speech recognition where available. If you paste text into another AI tool or use system dictation, that service handles it under its own privacy rules.'],
   ['sharing','Email, forms and searches','Downloading an email draft creates a file on your computer. When you send it, your mail provider and recipient receive the message and attachments. Search sites receive queries you open. If you use the Chrome helper, the employer’s site receives the fields you choose to fill.'],
   ['backups','Backups and deletion',hostedDemo?
    'An export creates a file you can share or delete. To remove the demo workspace, clear this site’s data in your browser. Delete any downloads separately.':
    'An export creates a file you can share or delete. Clearing browser data leaves the SQLite database on your computer. To delete the installed workspace, close Lodestar and delete its local database. Delete any exported copies separately.']
  ]
 };
}
