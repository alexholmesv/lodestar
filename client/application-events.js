'use strict';

// Application replies belong to a vacancy, independently of direct recruiter outreach.
const applicationReplyKinds = ['employer-reply', 'candidate-reply'];

// Compare calendar dates without shifting them to the browser's time zone.
function validApplicationDate(date) {
 return typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date) &&
  Number.isFinite(Date.parse(date)) && new Date(date).toISOString().slice(0, 10) === date;
}

// Accept legacy workspaces with no activity and reject malformed events before storage.
function validApplicationEvents(events) {
 if (events === undefined) return true;
 if (!Array.isArray(events)) return false;
 const ids = new Set();
 for (const event of events) {
  if (!event || typeof event.id !== 'string' || !event.id || ids.has(event.id) ||
      typeof event.jobId !== 'string' || !event.jobId ||
      !applicationReplyKinds.includes(event.kind) || !validApplicationDate(event.date) ||
      typeof event.note !== 'string' || event.note.length > 2000) return false;
  ids.add(event.id);
 }
 return true;
}

// Keep same-day entries in reverse entry order when their calendar dates tie.
function applicationReplyHistory(workspace, jobId) {
 return (workspace.applicationEvents || []).filter(event => event.jobId === jobId)
  .reverse().sort((first, second) => second.date.localeCompare(first.date));
}
