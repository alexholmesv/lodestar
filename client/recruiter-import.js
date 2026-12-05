'use strict';

// Convert a private or personal Lodestar backup into directory rows only.
// Mailbox data, message content, drafts, and other workspace records stay out.
function readRecruiterDirectory(text, fields, stages, markets) {
 const backup = JSON.parse(text);
 if (!Array.isArray(backup?.recruiters)) throw Error('Missing recruiter directory.');
 const extra = ['source', 'desk', 'phone'];
 const keys = [...fields.map(([key]) => key), ...extra];
 const ids = new Set();
 const sent = sentWorkspaceRecords(Array.isArray(backup.packs)
  ? backup.packs.filter(item => item && typeof item.sentId === 'string' && item.sentId)
  : []);
 const replies = new Set(Array.isArray(backup.recruiterReplies)
  ? backup.recruiterReplies.filter(item => typeof item?.recruiterId === 'string').map(item => item.recruiterId)
  : []);
 return backup.recruiters.map(row => {
  const id = typeof row?.id === 'string' ? row.id.trim() : '';
  if (!id || ids.has(id) ||
      typeof row.company !== 'string' || !row.company.trim()) throw Error('Invalid recruiter record.');
  ids.add(id);
  const contact = {id};
  for (const key of keys) {
   if (typeof row[key] === 'string') contact[key] = row[key].trim();
  }
  for (const key of ['url', 'source', 'portal']) {
   if (!contact[key]) continue;
   try {
    const url = new URL(contact[key]);
    const protocols = key === 'portal' ? ['https:'] : ['https:', 'http:'];
    if (!protocols.includes(url.protocol) || url.username || url.password) delete contact[key];
   } catch { delete contact[key]; }
  }
  if (!markets.includes(contact.market)) contact.market = 'Location unverified';
  if (!stages.includes(contact.stage)) contact.stage = 'To contact';
  contact.replyRecorded = row.replyRecorded === true || contact.stage === 'Replied' || replies.has(row.id);
  contact.contactRecorded = contact.replyRecorded || recruiterContacted(contact, sent) || row.contactRecorded === true;
  if (contact.replyRecorded && contact.stage !== 'Closed') contact.stage = 'Replied';
  else if (contact.contactRecorded && ['To contact','Drafted'].includes(contact.stage)) contact.stage = 'Contacted';
  return contact;
 });
}

// Match the same ID or agency, market, and named contact. Agency desks are separate
// from named contacts, including when both use the same published inbox.
function mergeRecruiterDirectory(existing, imported) {
 const identity = row => [row.company, row.market, row.contact].map(value =>
  (value || '').trim().toLowerCase()).join('\n');
 const ids = new Set(existing.map(row => row.id));
 const identities = new Set(existing.map(identity));
 const added = [];
 for (const row of imported) {
  const key = identity(row);
  if (ids.has(row.id) || identities.has(key)) continue;
  added.push(row);
  ids.add(row.id);
  identities.add(key);
 }
 return {recruiters:[...existing, ...added], added:added.length, skipped:imported.length-added.length};
}

// Import only from the personal workspace. The local DB confirms the write before
// any contact appears in the list. A stale revision leaves the workspace intact.
const recruiterImport = $('recruiter-import');
$('recruiter-import-section').hidden = hostedDemo || !customPreview;
recruiterImport.onchange = async () => {
 const file = recruiterImport.files[0];
 if (!file) return;
 const status = $('recruiter-import-status');
 const spanish = previewSetup?.profile.locale === 'es';
 const message = (en, es) => { status.textContent = spanish ? es : en; };
 recruiterImport.disabled = true;
 try {
  if (file.size > 8 * 1024 * 1024) throw Error('Backup too large.');
  const rows = readRecruiterDirectory(await file.text(), schemas.recruiters, recruiterStages, markets);
  if (!workspaceDiskWriter) {
   message('Open Lodestar with its launcher before importing.', 'Abre Lodestar con su iniciador antes de importar.');
   return;
  }
  const {recruiters, added, skipped} = mergeRecruiterDirectory(state.recruiters, rows);
  if (!added) {
   message('No new recruiters found.', 'No se encontraron contactos nuevos.');
   return;
  }
  const candidate = {...state, recruiters};
  if (!await restoreDiskWorkspace(candidate)) {
   message('Could not save. Wait for the workspace to finish saving and try again.',
    'No se pudo guardar. Espera a que termine el guardado y vuelve a intentarlo.');
   return;
  }
  state = candidate;
  render();
  message(`Added ${added}. Skipped ${skipped} already in your directory.`,
   `Añadidos: ${added}. Ya estaban en tu directorio: ${skipped}.`);
 } catch {
  message('Choose a valid Lodestar backup with recruiter records.',
   'Elige una copia de Lodestar que contenga contactos de selección.');
 } finally {
  recruiterImport.value = '';
  recruiterImport.disabled = false;
 }
};
