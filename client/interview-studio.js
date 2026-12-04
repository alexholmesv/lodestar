'use strict';

const interviewDialog = $('interview-dialog');
const interviewForm = $('interview-form');
let editingInterview = null;
const interviewSpanish = previewSetup?.profile.locale === 'es';
const interviewDateFormat = new Intl.DateTimeFormat(interviewSpanish ? 'es' : 'en', {dateStyle: 'medium', timeZone: 'UTC'});

// Match the interface language in setup while keeping stable status values on disk.
function interviewText(english, spanish) {
 return interviewSpanish ? spanish : english;
}

// Localize the fixed markup once. The stored option values remain in English.
function localizeInterviewStudio() {
 if (!interviewSpanish) return;
 const labels = {
  'interview-nav': 'Entrevistas', 'interview-rounds-title': 'Rondas de entrevista',
  'interviews-applications': 'Ver candidaturas',
  'interviews-empty': 'Abre una candidatura enviada y elige Pasar a entrevista para registrar la primera ronda.',
  'interview-close': 'Cerrar', 'interview-name-label': 'Nombre de la ronda',
  'interview-date-label': 'Fecha de la entrevista', 'interview-status-label': 'Estado',
  'interview-scheduled': 'Programada', 'interview-attended': 'Realizada', 'interview-cancelled': 'Cancelada',
  'interview-format-label': 'Formato (opcional)', 'interview-followup-label': 'Fecha de seguimiento (opcional)',
  'interview-note-label': 'Notas (opcional)', 'interview-save': 'Guardar ronda'
 };
 for (const [id, label] of Object.entries(labels)) $(id).textContent = label;
 $('interview-form').elements.format.placeholder = 'Videollamada, teléfono o presencial';
}

localizeInterviewStudio();

// Open Interview Studio next to the source application. Start the first round if needed.
function moveToInterview(job) {
 show('interviews');
 const existing = (state.interviewRounds || []).find(round => round.jobId === job.id);
 if (existing) document.getElementById('interview-' + existing.id)?.focus();
 else editInterviewRound(job);
}

// Keep edits attached to the original application. Create IDs only when a new round is opened.
function editInterviewRound(job, round) {
 const count = (state.interviewRounds || []).filter(item => item.jobId === job.id).length;
 editingInterview = {jobId: job.id, id: round?.id || uid(), existing: Boolean(round)};
 interviewForm.reset();
 $('interview-dialog-title').textContent = round ? interviewText('Edit interview round','Editar ronda') : interviewText('Add interview round','Añadir ronda');
 $('interview-dialog-role').textContent = job.role + ' · ' + job.company;
 $('interview-form-status').textContent = '';
 const fields = interviewForm.elements;
 fields.name.value = round?.name || interviewText('Round ','Ronda ') + (count + 1);
 fields.date.value = round?.date || localApplicationDate();
 fields.status.value = round?.status || 'Scheduled';
 fields.format.value = round?.format || '';
 fields.followUp.value = round?.followUp || '';
 fields.note.value = round?.note || '';
 interviewDialog.showModal();
}

// Render the stored rounds with a direct route back to the application and its documents.
function renderInterviewStudio() {
 const list = $('interview-round-list');
 const jobs = new Map(state.jobs.map(job => [job.id, job]));
 const rounds = (state.interviewRounds || []).filter(round => jobs.has(round.jobId))
  .sort((first, second) => second.date.localeCompare(first.date));
 $('interviews-empty').hidden = rounds.length > 0;
 list.replaceChildren(...rounds.map(round => {
  const job = jobs.get(round.jobId);
  const card = node('article', undefined, 'panel application-card');
  card.id = 'interview-' + round.id;
  card.tabIndex = -1;
  const actions = node('div', undefined, 'filters');
  actions.append(button(interviewText('Prepare for interview','Preparar entrevista'), () => openInterviewPrep(job, round)),
   button(interviewText('Edit round','Editar ronda'), () => editInterviewRound(job, round)),
   button(interviewText('Add another round','Añadir otra ronda'), () => editInterviewRound(job)),
   button(interviewText('View application','Ver candidatura'), () => goToApplication(job)));
  card.append(node('h3', round.name), node('p', job.role + ' · ' + job.company),
   node('p', [$('interview-' + round.status.toLowerCase()).textContent, interviewDateFormat.format(new Date(round.date)), round.format].filter(Boolean).join(' · ')));
  if (round.followUp) card.append(node('p', interviewText('Follow up ','Seguimiento ') + interviewDateFormat.format(new Date(round.followUp))));
  if (round.note) card.append(node('p', round.note));
  card.append(actions);
  return card;
 }));
}

// Save one round per submit and retain existing round IDs when editing.
interviewForm.onsubmit = event => {
 event.preventDefault();
 const status = $('interview-form-status');
 if (!interviewDialog.open || !editingInterview) return;
 const {jobId, id, existing} = editingInterview;
 const job = state.jobs.find(item => item.id === jobId);
 const rounds = state.interviewRounds || [];
 const index = rounds.findIndex(item => item.id === id);
 if (!job || !applicationInHistory(job) || (existing && index === -1)) {
  status.textContent = interviewText('This application or round is no longer available.','La candidatura o la ronda ya no está disponible.');
  return;
 }
 const {name, date, status: stage, format, note, followUp} = interviewForm.elements;
 const round = {id, jobId, name: name.value.trim(), date: date.value, status: stage.value,
  format: format.value.trim(), note: note.value.trim(), followUp: followUp.value};
 if (!validInterviewRounds([round])) {
  status.textContent = interviewText('Check the round name and dates.','Revisa el nombre y las fechas de la ronda.');
  return;
 }
 if (rounds.some(item => item.id !== id && item.jobId === jobId && item.date === round.date &&
     item.name.toLowerCase() === round.name.toLowerCase())) {
  status.textContent = interviewText('A round with this name and date already exists for this application.','Ya hay una ronda con ese nombre y fecha para esta candidatura.');
  return;
 }
 state.interviewRounds = index === -1 ? [...rounds, round] : rounds.map(item => item.id === id ? round : item);
 editingInterview = null;
 save();
 interviewDialog.close();
 renderInterviewStudio();
 document.getElementById('interview-' + id)?.focus();
};

$('interviews-applications').onclick = () => show('applications');
