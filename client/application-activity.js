'use strict';

const applicationActivityDialog = $('application-activity');
const applicationReplyForm = $('application-reply-form');
let activityJobId;
const activitySpanish = previewSetup?.profile.locale === 'es';
// Give the card action and dialog the same name.
function applicationActivityLabel() {
 return activitySpanish ? 'Actividad de la candidatura' : 'Application activity';
}
const applicationReplyLabels = activitySpanish ? {
 'employer-reply': 'Respondió la empresa o el contacto de selección',
 'candidate-reply': 'He respondido'
} : {
 'employer-reply': 'Employer or recruiter replied',
 'candidate-reply': 'I replied'
};
const activityDateFormat = new Intl.DateTimeFormat(activitySpanish ? 'es' : 'en', {dateStyle: 'medium', timeZone: 'UTC'});

// Apply the interface language selected in setup to the dialog controls.
function localizeApplicationActivity() {
 if (!activitySpanish) return;
 const labels = {
  'application-activity-title': applicationActivityLabel(),
  'application-activity-close': 'Cerrar',
  'application-activity-empty': 'Aún no hay respuestas registradas para esta candidatura.',
  'application-reply-who': '¿Quién respondió?',
  'application-reply-employer': 'La empresa o el contacto de selección',
  'application-reply-candidate': 'He respondido',
  'application-reply-date': 'Fecha de la respuesta',
  'application-reply-note': 'Notas sobre la respuesta (opcional)',
  'application-reply-save': 'Registrar respuesta'
 };
 for (const [id, label] of Object.entries(labels)) $(id).textContent = label;
}

// Pre-fill the device's calendar day even near midnight.
function localApplicationDate() {
 const now = new Date();
 return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

localizeApplicationActivity();

// Refresh the open timeline from saved workspace records, including after device sync.
function renderApplicationActivity() {
 if (!applicationActivityDialog.open) return;
 const history = applicationReplyHistory(state, activityJobId);
 $('application-activity-empty').hidden = history.length > 0;
 $('application-activity-events').replaceChildren(...history.map(event => {
  const item = node('li', undefined, 'record');
  item.append(node('strong', applicationReplyLabels[event.kind]), node('small', activityDateFormat.format(new Date(event.date))));
  if (event.note) item.append(node('p', event.note));
  return item;
 }));
}

// Open the activity for an already submitted application and focus the reply controls.
function openApplicationActivity(job) {
 activityJobId = job.id;
 $('application-activity-role').textContent = job.role + ' · ' + job.company;
 $('application-activity-status').textContent = '';
 applicationReplyForm.reset();
 applicationReplyForm.elements.date.value = localApplicationDate();
 applicationActivityDialog.showModal();
 renderApplicationActivity();
}

// Record an explicit reply without changing the application's stage or sending anything.
applicationReplyForm.onsubmit = event => {
 event.preventDefault();
 const status = $('application-activity-status');
 const job = state.jobs.find(record => record.id === activityJobId);
 if (!job || !applicationInHistory(job)) {
  status.textContent = activitySpanish ? 'La candidatura ya no figura entre las enviadas.' : 'This application is no longer in submitted history.';
  return;
 }
 const {kind, date, note} = applicationReplyForm.elements;
 const reply = {id: uid(), jobId: job.id, kind: kind.value, date: date.value, note: note.value.trim()};
 if (!validApplicationEvents([reply])) {
  status.textContent = activitySpanish ? 'Revisa la fecha de la respuesta.' : 'Check the reply date and try again.';
  return;
 }
 (state.applicationEvents ||= []).push(reply);
 const kept = save();
 renderApplicationActivity();
 applicationReplyForm.reset();
 date.value = localApplicationDate();
 status.textContent = kept
  ? (activitySpanish ? 'Respuesta registrada.' : 'Reply recorded.')
  : (activitySpanish ? 'La respuesta solo está disponible en esta pestaña.' : 'The reply is available in this tab only.');
};
