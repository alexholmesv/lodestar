'use strict';

// Shares the unsaved review state for both local import sources.
let pendingCvText = '';
let pendingLinkedIn = false;
let activeProfileImport = null;
let importedProfileFields = [];
let importedHistoryRows = [];

// Read a selected file into the local launcher's JSON transport without using a path.
function readProfileImportFile(file) {
 return new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result.split(',')[1]);
  reader.onerror = () => reject(Error('The file could not be opened.'));
  reader.readAsDataURL(file);
 });
}

// Stage either source in the same editor without overwriting existing profile values.
function stageProfileImport(profile, history) {
 let atCapacity = false;
 for (const field of profileFields) {
  const control = personalProfileForm.elements[field];
  const suggestion = profile[field];
  if (!control.value.trim() && typeof suggestion === 'string' && suggestion) {
   control.value = suggestion.slice(0, control.maxLength);
   control.dataset.imported = '';
   importedProfileFields.push({ control, value: control.value });
  }
 }
 const existing = readProfileHistory();
 for (const [kind, entries] of Object.entries(history)) {
  const fields = Object.keys(profileHistoryFields[kind]);
  const fingerprint = entry => {
   const identity = kind === 'work' ? ['employer', 'title'] : ['institution', 'qualification'];
   const keys = entry.start && identity.every(field => entry[field]) ? [...identity, 'start', 'end'] : fields;
   return JSON.stringify(keys.map(field => entry[field].trim().toLowerCase().replace(/\s+/gu, ' ')));
  };
  const seen = new Set((existing?.[kind] || []).map(fingerprint));
  for (const entry of entries) {
   const key = fingerprint(entry);
   if (seen.has(key)) continue;
   const row = addProfileHistoryEntry(kind, entry);
   if (row) {
    row.dataset.imported = '';
    importedHistoryRows.push(row);
    seen.add(key);
   } else atCapacity = true;
  }
 }
 if (!importedHistoryRows.length && !importedProfileFields.length && pendingLinkedIn) return { added: 0, atCapacity };
 if (importedProfileFields.some(({ control }) => $('profile-application-details').contains(control))) {
  $('profile-application-details').open = true;
 }
 $('profile-history-editor').open = true;
 $('cv-import-confirm').checked = false;
 $('cv-import-confirm-label').hidden = false;
 $('cv-import-discard').hidden = false;
 $('profile-import-review').hidden = false;
 $('profile-review-title').focus();
 updateProfileImportControls();
 return { added: importedHistoryRows.length + importedProfileFields.length, atCapacity };
}

// Prevent another import from replacing a pending request or an unsaved review.
function updateProfileImportControls() {
 const locked = Boolean(activeProfileImport || pendingCvText || pendingLinkedIn);
 $('cv-import-run').disabled = locked;
 $('linkedin-import-file').disabled = locked;
}

// Issue a token invalidated when another workspace is loaded or the review is cleared.
function beginProfileImport() {
 if (activeProfileImport || pendingCvText || pendingLinkedIn) return null;
 activeProfileImport = {};
 updateProfileImportControls();
 return activeProfileImport;
}

// Release only the request that currently owns the import controls.
function finishProfileImport(token) {
 if (activeProfileImport !== token) return;
 activeProfileImport = null;
 updateProfileImportControls();
}

// Clear the unsaved review when a saved workspace is reloaded or a review is accepted.
function clearProfileImport() {
 for (const { control } of importedProfileFields) delete control.dataset.imported;
 for (const row of importedHistoryRows) delete row.dataset.imported;
 pendingCvText = '';
 pendingLinkedIn = false;
 activeProfileImport = null;
 importedProfileFields = [];
 importedHistoryRows = [];
 $('cv-import-confirm-label').hidden = true;
 $('profile-import-review').hidden = true;
 $('cv-import-confirm').checked = false;
 $('cv-import-source').hidden = true;
 $('cv-import-source-text').value = '';
 $('cv-import-file').value = '';
 $('cv-import-paste').value = '';
 $('linkedin-import-file').value = '';
 $('linkedin-import-status').textContent = '';
 $('cv-import-discard').hidden = true;
 $('cv-import-status').textContent = '';
 updateProfileImportControls();
}

// Remove only the new rows and unchanged proposed contact or profile values.
function discardProfileImport() {
 const source = pendingLinkedIn ? 'linkedin-import-file' : 'cv-import-file';
 for (const { control, value } of importedProfileFields) {
  if (control.value === value) control.value = '';
 }
 for (const row of importedHistoryRows) row.remove();
 clearProfileImport();
 $(source).focus();
}

// Confirm the import. Add a CV variant only when the user chose that source.
function saveReviewedProfileImport() {
 if (!pendingCvText && !pendingLinkedIn) return true;
 if (!$('cv-import-confirm').checked) {
  $('cv-import-confirm').focus();
  notify(previewSetup.profile.locale === 'es' ? 'Confirma que has revisado los datos antes de guardar.' :
   'Check every imported field and confirm your review before saving.');
  return false;
 }
 if (pendingCvText && !state.variants.some(variant => variant.body === pendingCvText)) {
  state.variants.push({ id: uid(), name: 'Imported CV', body: pendingCvText });
 }
 clearProfileImport();
 return true;
}

if (customPreview && !hostedDemo && typeof fetch === 'function') {
 if (previewSetup.profile.locale === 'es') {
  $('profile-review-title').textContent = 'Revisa los datos importados';
  $('profile-review-help').textContent = 'Comprueba los campos destacados con el original y confirma antes de guardar más abajo.';
  $('cv-import-confirm-text').textContent = 'He revisado cada dato importado con el documento original.';
  $('cv-import-discard').textContent = 'Descartar datos importados';
 }
 $('cv-import-discard').onclick = discardProfileImport;
 personalProfileForm.addEventListener('input', event => {
  if ((pendingCvText || pendingLinkedIn) && event.target !== $('cv-import-confirm')) $('cv-import-confirm').checked = false;
 });
}
