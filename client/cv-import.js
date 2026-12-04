'use strict';

// Sends one selected CV to the loopback launcher and stages suggestions for review.
const cvImportRoute = '/api/local-ai/import-cv';
const cvImportMaxBytes = 2 * 1024 * 1024;
let pendingCvText = '';
let importedProfileFields = [];
let importedHistoryRows = [];

const cvImportSpanish = {
 'cv-import-heading': 'Importar CV',
 'cv-import-help': 'Qwen lee el CV en este ordenador y propone datos del perfil, experiencia y formación para revisar.',
 'cv-import-file-label': 'Archivo del CV (Word, PDF o texto, hasta 2 MB)',
 'cv-import-paste-label': 'Pegar el texto del CV',
 'cv-import-run': 'Leer con Qwen en local',
 'cv-import-discard': 'Descartar sugerencias del CV',
 'cv-import-setup': 'Configurar IA local',
 'cv-import-source-label': 'Consultar el texto del CV',
 'cv-import-confirm-text': 'He comprobado cada dato importado con mi CV.'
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
 const content = await new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result.split(',')[1]);
  reader.onerror = () => reject(Error('The CV file could not be opened.'));
  reader.readAsDataURL(file);
 });
 return { kind, content };
}

// Merge suggestions into the visible editor. Leave saved records and typed values intact.
function previewCvImport(result) {
 if (typeof result?.text !== 'string' || !result.text.trim() || result.text.length > 12000 ||
     !result.profile || !result.history || !validProfileHistory(result.history)) {
  throw Error('Qwen did not return a readable CV review.');
 }
 for (const field of profileFields) {
  const control = personalProfileForm.elements[field];
  const suggestion = result.profile[field];
  if (!control.value.trim() && typeof suggestion === 'string' && suggestion) {
   control.value = suggestion.slice(0, control.maxLength);
   importedProfileFields.push({ control, value: control.value });
  }
 }
 const existing = readProfileHistory();
 for (const [kind, entries] of Object.entries(result.history)) {
  const fields = Object.keys(profileHistoryFields[kind]);
  const fingerprint = entry => JSON.stringify(fields.map(field => entry[field]));
  const seen = new Set((existing?.[kind] || []).map(fingerprint));
  for (const entry of entries) {
   const key = fingerprint(entry);
   if (seen.has(key)) continue;
   const row = addProfileHistoryEntry(kind, entry);
   if (row) {
    importedHistoryRows.push(row);
    seen.add(key);
   }
  }
 }
 pendingCvText = result.text;
 $('cv-import-source-text').value = result.text;
 $('cv-import-source').hidden = false;
 $('profile-history-editor').open = true;
 $('cv-import-confirm').checked = false;
 $('cv-import-confirm-label').hidden = false;
 $('cv-import-discard').hidden = false;
}

// Fetch suggestions only after a click. Ignore responses superseded by a workspace reload.
async function requestCvImport() {
 const run = $('cv-import-run');
 const status = $('cv-import-status');
 const spanish = previewSetup?.profile.locale === 'es';
 const snapshot = state;
 run.disabled = true;
 status.textContent = spanish ? 'Qwen está leyendo el CV en este ordenador…' : 'Qwen is reading the CV on this computer…';
 try {
  const request = await cvImportRequest($('cv-import-file').files[0], $('cv-import-paste').value);
  const response = await fetch(cvImportRoute, { method: 'POST', headers: { 'Content-Type': 'application/json' },
   body: JSON.stringify(request) });
  const result = await response.json();
  if (state !== snapshot) return;
  if (!response.ok) throw Error(result.error);
  previewCvImport(result);
  status.textContent = spanish ? 'Revisa los datos propuestos y pulsa Guardar perfil para usarlos.' :
   'Check the suggested fields below, then save the profile. Blank fields need your input.';
 } catch (error) {
  if (state !== snapshot) return;
  run.disabled = false;
  status.textContent = error.message || 'The CV could not be read. Try again.';
 }
}

// Clear the unsaved review when a saved workspace is reloaded or a review is accepted.
function clearCvImport() {
 pendingCvText = '';
 importedProfileFields = [];
 importedHistoryRows = [];
 $('cv-import-confirm-label').hidden = true;
 $('cv-import-confirm').checked = false;
 $('cv-import-source').hidden = true;
 $('cv-import-source-text').value = '';
 $('cv-import-file').value = '';
 $('cv-import-paste').value = '';
 $('cv-import-run').disabled = false;
 $('cv-import-discard').hidden = true;
 $('cv-import-status').textContent = '';
}

// Remove only the new rows and unchanged proposed contact or profile values.
function discardCvImport() {
 for (const { control, value } of importedProfileFields) {
  if (control.value === value) control.value = '';
 }
 for (const row of importedHistoryRows) row.remove();
 clearCvImport();
 $('cv-import-file').focus();
}

// Add the candidate-approved original CV once. The normal profile save commits both records.
function saveReviewedCvImport() {
 if (!pendingCvText) return true;
 if (!$('cv-import-confirm').checked) {
  $('cv-import-confirm').focus();
  notify('Check every imported field and confirm your review before saving.');
  return false;
 }
 if (!state.variants.some(variant => variant.body === pendingCvText)) {
  state.variants.push({ id: uid(), name: 'Imported CV', body: pendingCvText });
 }
 clearCvImport();
 return true;
}

if (customPreview && !hostedDemo && typeof fetch === 'function') {
 fetch('/api/local-ai/source-review', { cache: 'no-store' }).then(response => response.ok ? response.json() : null).then(info => {
  if (info?.cvImport !== true) return;
  if (previewSetup.profile.locale === 'es') {
   for (const [id, label] of Object.entries(cvImportSpanish)) $(id).textContent = label;
  }
  $('cv-import').hidden = false;
 }).catch(() => {});
 $('cv-import-run').onclick = requestCvImport;
 $('cv-import-discard').onclick = discardCvImport;
 personalProfileForm.addEventListener('input', event => {
  if (pendingCvText && event.target !== $('cv-import-confirm')) $('cv-import-confirm').checked = false;
 });
}
