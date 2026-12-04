'use strict';

// Imports a member-selected archive through the local launcher and opens the shared review.
const linkedinImportRoute = '/api/local-profile/import-linkedin';
const linkedinCsvNames = ['profile.csv', 'positions.csv', 'education.csv', 'email addresses.csv', 'phone numbers.csv',
 'skills.csv', 'languages.csv', 'certifications.csv'];
const linkedinSpanish = {
 'linkedin-import-title': 'Importar datos de LinkedIn',
 'linkedin-import-help': '¿Dónde consigo el archivo?',
 'linkedin-import-settings': 'Abre LinkedIn en un ordenador. En Yo, entra en Ajustes y privacidad, después en Privacidad de datos y en Descargar tus datos.',
 'linkedin-import-request': 'Selecciona Perfil, Puestos y Formación. Añade Correo electrónico, Números de teléfono, Aptitudes, Idiomas o Certificaciones si quieres importarlos. Pulsa Solicitar archivo.',
 'linkedin-import-unzip': 'Cuando LinkedIn te avise por correo, descarga el ZIP. Puedes dejarlo comprimido.',
 'linkedin-import-guide': 'Instrucciones de descarga de LinkedIn',
 'linkedin-import-file-label': 'Suelta el ZIP aquí o selecciona un archivo',
 'linkedin-import-formats': 'ZIP de hasta 10 MB o archivos CSV del perfil y la trayectoria de hasta 512 KB cada uno.',
 'linkedin-import-privacy': 'Los datos de perfil y trayectoria se leen en este ordenador. Revísalos antes de guardarlos.'
};

// Accept the ZIP or the explicitly named files from it. Check sizes before reading bytes.
function validLinkedInFiles(files) {
 const names = files.map(file => file.name.toLowerCase());
 if (files.length === 1 && names[0].endsWith('.zip')) {
  return files[0].size > 0 && files[0].size <= 10 * 1024 * 1024;
 }
 return files.length > 0 && new Set(names).size === files.length && files.every((file, index) =>
  linkedinCsvNames.includes(names[index]) && file.size > 0 && file.size <= 512 * 1024);
}

// Read the archive locally, filter the response, and stage only as-yet-unsaved entries.
async function requestLinkedInImport(selection) {
 const files = Array.from(selection);
 const status = $('linkedin-import-status');
 const spanish = previewSetup.profile.locale === 'es';
 const token = beginProfileImport();
 if (!token) {
  status.textContent = spanish ? 'Termina o descarta la importación anterior.' : 'Finish or discard the current import first.';
  return;
 }
 const fileHelp = spanish ? 'Elige el ZIP de LinkedIn (hasta 10 MB) o los CSV del perfil y la trayectoria (hasta 512 KB cada uno).' :
  'Choose the LinkedIn ZIP (up to 10 MB) or supported profile and career CSVs (up to 512 KB each).';
 status.textContent = spanish ? 'Leyendo el archivo en este ordenador…' : 'Reading the export on this computer…';
 try {
  if (!validLinkedInFiles(files)) {
   status.textContent = fileHelp;
   return;
  }
  const entries = await Promise.all(files.map(async file => ({ name: file.name, content: await readProfileImportFile(file) })));
  if (activeProfileImport !== token) return;
  const response = await fetch(linkedinImportRoute, { method: 'POST', headers: { 'Content-Type': 'application/json' },
   body: JSON.stringify({ files: entries }) });
  const result = await response.json();
  if (activeProfileImport !== token) return;
  if (!response.ok || !result?.profile || !result.history || !validProfileHistory(result.history)) {
   status.textContent = spanish ? 'No se han podido leer los datos. Comprueba qué categorías elegiste al pedir el archivo.' :
    'No supported entries could be read. Check which categories you selected when requesting the export.';
   return;
  }
  pendingLinkedIn = true;
  const { added, atCapacity } = stageProfileImport(result.profile, result.history);
  if (!added) {
   pendingLinkedIn = false;
   status.textContent = spanish ? 'No se han añadido datos. Comprueba los datos guardados y el límite de 25 registros por sección.' :
    'No new details were added. Check your existing entries and the limit of 25 history records per section.';
   return;
  }
  status.textContent = spanish ? 'Revisa los campos añadidos y confirma los datos antes de guardar el perfil.' :
   'Review the added profile and career details, then confirm and save your profile.';
  if (atCapacity) status.textContent += spanish ? ' Alguna sección alcanzó el límite de 25 registros.' :
   ' One or more sections reached the 25-entry limit.';
 } catch {
  if (activeProfileImport === token) status.textContent = spanish ? 'No se ha podido abrir el archivo. Vuelve a intentarlo.' :
   'The export could not be opened. Try again.';
 } finally {
  if (activeProfileImport === token) $('linkedin-import-file').value = '';
  finishProfileImport(token);
 }
}

// Native file selection and drag and drop call the same import path.
function enableLinkedInImport() {
 const file = $('linkedin-import-file');
 const drop = $('linkedin-import-drop');
 file.onchange = () => {
  if (file.files.length) requestLinkedInImport(file.files);
 };
 drop.ondragover = event => {
  event.preventDefault();
  if (!file.disabled) drop.dataset.dragging = 'true';
 };
 drop.ondragleave = () => delete drop.dataset.dragging;
 drop.ondrop = event => {
  event.preventDefault();
  delete drop.dataset.dragging;
  if (event.dataTransfer.files.length) requestLinkedInImport(event.dataTransfer.files);
 };
 if (previewSetup.profile.locale === 'es') {
  for (const [id, label] of Object.entries(linkedinSpanish)) $(id).textContent = label;
 }
 $('linkedin-import').hidden = false;
 $('linkedin-import-instructions').open = true;
 if (globalThis.location?.hash === '#linkedin-import') $('linkedin-import-title').focus();
}

if (customPreview && !hostedDemo && typeof fetch === 'function') {
 fetch('/api/local-ai/source-review', { cache: 'no-store' }).then(response => response.ok ? response.json() : null).then(info => {
  if (info?.cvImport === true) enableCvImport();
  if (info?.linkedinImport === true) enableLinkedInImport();
 }).catch(() => {});
}
