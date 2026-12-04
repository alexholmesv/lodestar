'use strict';

// Sends one selected CV to the loopback launcher and stages suggestions for review.
const cvImportRoute = '/api/local-ai/import-cv';
const cvImportMaxBytes = 2 * 1024 * 1024;
const cvImportSpanish = {
 'cv-import-heading': 'Importar CV',
 'cv-import-help': 'Qwen lee el CV en este ordenador y propone datos del perfil, experiencia y formación para revisar.',
 'cv-import-file-label': 'Archivo del CV (Word, PDF o texto, hasta 2 MB)',
 'cv-import-paste-label': 'Pegar el texto del CV',
 'cv-import-run': 'Leer con Qwen en local',
 'cv-import-setup': 'Configurar IA local',
 'cv-import-source-label': 'Consultar el texto del CV'
};

// Read the file or pasted text without using its filename as a server path.
async function cvImportRequest(file, pastedText) {
 if (!file) {
  if (!pastedText.trim()) throw Error('Choose a CV file or paste its text.');
  return { kind: 'text', content: pastedText.trim() };
 }
 const kind = file.name.split('.').at(-1).toLowerCase();
 if (!['docx', 'pdf', 'txt'].includes(kind) || file.size > cvImportMaxBytes) {
  throw Error('Choose a Word, PDF or text CV up to 2 MB.');
 }
 if (kind === 'txt') return { kind: 'text', content: await file.text() };
 return { kind, content: await readProfileImportFile(file) };
}

// Merge suggestions into the visible editor. Leave saved records and typed values intact.
function previewCvImport(result) {
 if (typeof result?.text !== 'string' || !result.text.trim() || result.text.length > 12000 ||
     !result.profile || !result.history || !validProfileHistory(result.history)) {
  throw Error('Qwen did not return a readable CV review.');
 }
 stageProfileImport(result.profile, result.history);
 pendingCvText = result.text;
 $('cv-import-source-text').value = result.text;
 $('cv-import-source').hidden = false;
}

// Fetch suggestions only after a click. Ignore responses superseded by a workspace reload.
async function requestCvImport() {
 const token = beginProfileImport();
 if (!token) return;
 const status = $('cv-import-status');
 const spanish = previewSetup?.profile.locale === 'es';
 status.textContent = spanish ? 'Qwen está leyendo el CV en este ordenador…' : 'Qwen is reading the CV on this computer…';
 try {
  const request = await cvImportRequest($('cv-import-file').files[0], $('cv-import-paste').value);
  if (activeProfileImport !== token) return;
  const response = await fetch(cvImportRoute, { method: 'POST', headers: { 'Content-Type': 'application/json' },
   body: JSON.stringify(request) });
  const result = await response.json();
  if (activeProfileImport !== token) return;
  if (!response.ok) throw Error(result.error);
  previewCvImport(result);
  status.textContent = spanish ? 'Revisa los datos propuestos y pulsa Guardar perfil para usarlos.' :
   'Check the suggested fields below, then save the profile. Blank fields need your input.';
 } catch (error) {
  if (activeProfileImport === token) status.textContent = error.message || 'The CV could not be read. Try again.';
 } finally {
  finishProfileImport(token);
 }
}

// Set up the CV controls after the local launcher's capability check.
function enableCvImport() {
 if (previewSetup.profile.locale === 'es') {
  for (const [id, label] of Object.entries(cvImportSpanish)) $(id).textContent = label;
 }
 $('cv-import').hidden = false;
 $('cv-import-run').onclick = requestCvImport;
}
