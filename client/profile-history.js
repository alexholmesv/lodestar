'use strict';

// Owns the editable history format used by the profile, backups and form handoff.
const profileHistoryFields = {
 work: { title: 'Job title', employer: 'Employer', start: 'Start date', end: 'End date', description: 'Role description' },
 education: { institution: 'Institution', qualification: 'Qualification', field: 'Field of study', start: 'Start date', end: 'End date' }
};
const profileHistoryLimit = 25;
const profileHistoryDate = '[0-9]{4}(?:-(?:0[1-9]|1[0-2])(?:-(?:0[1-9]|[12][0-9]|3[01]))?)?';

// Accepts older profiles without history and rejects malformed imported records.
function validProfileHistory(history) {
 if (history === undefined) return true;
 if (!history || typeof history !== 'object' || Array.isArray(history)) return false;
 return Object.entries(history).every(([kind, entries]) => {
  if (!Object.hasOwn(profileHistoryFields, kind) || !Array.isArray(entries) || entries.length > profileHistoryLimit) return false;
  const fields = profileHistoryFields[kind];
  return entries.every(entry => entry && typeof entry === 'object' && !Array.isArray(entry) &&
   Object.keys(entry).every(key => Object.hasOwn(fields, key)) &&
   Object.keys(fields).every(key => typeof entry[key] === 'string' &&
    entry[key].length <= (key === 'description' ? 2000 : 160) &&
    (!['start', 'end'].includes(key) || !entry[key] || new RegExp('^' + profileHistoryDate + '$').test(entry[key]))));
 });
}

// Renders one removable entry using native form validation for partial dates.
function addProfileHistoryEntry(kind, entry = {}) {
 const list = $('profile-' + kind);
 if (list.children.length >= profileHistoryLimit) return;
 const row = node('fieldset', undefined, 'profile-history-entry');
 row.append(node('legend', kind === 'work' ? 'Job' : 'Education entry'));
 for (const [key, title] of Object.entries(profileHistoryFields[kind])) {
  const label = node('label', title, key === 'description' ? 'profile-history-wide' : undefined);
  const input = node(key === 'description' ? 'textarea' : 'input');
  input.dataset.historyField = key;
  input.value = entry[key] || '';
  input.maxLength = key === 'description' ? 2000 : 160;
  if (['start', 'end'].includes(key)) {
   input.pattern = profileHistoryDate;
   input.title = 'Use YYYY, YYYY-MM or YYYY-MM-DD';
  }
  label.append(input);
  row.append(label);
 }
 const remove = button('Remove entry', () => {
  row.remove();
  $('add-profile-' + kind).focus();
 });
 remove.type = 'button';
 row.append(remove);
 list.append(row);
 return row;
}

// Hydrates both lists when the profile loads or the workspace is restored.
function renderProfileHistory(history) {
 for (const kind of Object.keys(profileHistoryFields)) {
  $('profile-' + kind).replaceChildren();
  if (validProfileHistory(history)) {
   for (const entry of history?.[kind] || []) addProfileHistoryEntry(kind, entry);
  }
 }
}

// Returns only entries with data, keeping old contact-only payloads compatible.
function readProfileHistory() {
 const history = {};
 for (const kind of Object.keys(profileHistoryFields)) {
  const entries = Array.from($('profile-' + kind).children, row => Object.fromEntries(
   Array.from(row.querySelectorAll('[data-history-field]'), input => [input.dataset.historyField, input.value.trim()])
  )).filter(entry => Object.values(entry).some(Boolean));
  if (entries.length) history[kind] = entries;
 }
 return Object.keys(history).length ? history : undefined;
}
