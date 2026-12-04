'use strict';

const interviewPrepDialog = $('interview-prep-dialog');
const interviewPrepForm = $('interview-prep-form');
const interviewPrepLanguage = writingLanguagePicker($('interview-prep-language'),
 $('interview-prep-language-other'), 'Interview language', 'Interface language');
let interviewPrepTarget;
let interviewPrepRequest;
let interviewPracticeBrief = '';

// Keep setup and interview writing languages independent.
function localizeInterviewPrep() {
 const labels = {
  'interview-prep-title': 'Preparar la entrevista', 'interview-prep-close': 'Cerrar',
  'interview-prep-language-label': 'Idioma de la entrevista',
  'interview-prep-vacancy-label': 'Requisitos de la vacante',
  'interview-prep-evidence-label': 'Ejemplos de tu experiencia confirmada (opcional)',
  'interview-prep-hint': 'Incluye un ejemplo por línea. Usa solo hechos que puedas explicar en la entrevista.',
  'interview-prep-use-cv': 'Traer ejemplos del CV aprobado',
  'interview-prep-generate': 'Preparar con Qwen local',
  'interview-prep-copy': 'Copiar resumen para practicar',
  'interview-prep-output-label': 'Resumen para practicar'
 };
 if (interviewSpanish) for (const [id, label] of Object.entries(labels)) $(id).textContent = label;
 interviewPrepLanguage.localize(interviewSpanish ? 'es' : 'en',
  interviewText('Interface language','Idioma de la interfaz'), interviewText('Interview language','Idioma de la entrevista'));
}
localizeInterviewPrep();

// Use an approved CV only when the user explicitly asks to bring over examples.
function approvedInterviewExamples(jobId) {
 const pack = state.packs.find(item => item.record === 'job:' + jobId && isApproved(item, 'cv'));
 return String(pack?.text?.cv || '').split('\n').map(line => line.match(/^\s*[-•]\s+(.+)$/)?.[1]?.trim())
  .filter(line => line && line.length <= 400).slice(0, 12);
}

// Load the chosen role and round. The hosted demo presents only authored fictional suggestions.
function openInterviewPrep(job, round) {
 interviewPrepTarget = {jobId: job.id, roundId: round.id};
 resetInterviewPractice();
 interviewPrepForm.reset();
 interviewPrepLanguage.set();
 $('interview-prep-context').textContent = job.role + ' · ' + job.company + ' · ' + round.name;
 $('interview-prep-form').hidden = hostedDemo;
 $('interview-prep-copy').hidden = hostedDemo;
 $('interview-prep-output').hidden = true;
 $('interview-prep-results').replaceChildren();
 $('interview-prep-status').textContent = '';
 $('interview-prep-use-cv').hidden = !approvedInterviewExamples(job.id).length;
 $('interview-prep-vacancy').value = String(job.description || '').slice(0, 5000);
 interviewPracticeBrief = '';
 if (hostedDemo) showInterviewDemo(job, round);
 interviewPrepDialog.showModal();
}

// Render a fixed preview for the fictional role without making model or network requests.
function showInterviewDemo(job, round) {
 if (job.id !== fictionalInterviewJobId || !['demo-interview-intro','demo-interview-panel'].includes(round.id)) {
  $('interview-prep-status').textContent = interviewText('Local Qwen is available in the downloadable edition.',
   'Qwen local está disponible en la edición descargable.');
  return;
 }
 const intro = round.id === 'demo-interview-intro';
 $('interview-prep-status').textContent = interviewText('Fictional practice example. The personal edition can generate questions with local Qwen.',
  'Ejemplo ficticio de práctica. La edición personal puede generar preguntas con Qwen local.');
 const question = intro
  ? interviewText('How have you coordinated a release across teams?','¿Cómo has coordinado un lanzamiento entre distintos equipos?')
  : interviewText('How would you handle a change in priorities just before release?','¿Cómo gestionarías un cambio de prioridades justo antes de un lanzamiento?');
 const focus = intro
  ? interviewText('Explain the teams involved, what you coordinated and the outcome.','Explica qué equipos participaron, qué coordinaste y cuál fue el resultado.')
  : interviewText('Explain how you would weigh the trade-offs and agree the revised plan.','Explica cómo valorarías las opciones y acordarías el nuevo plan.');
 renderInterviewQuestions([{question, focus, example: ''}]);
}

// Keep the evidence line as supplied. Qwen's coaching is a suggestion, not a candidate claim.
function renderInterviewQuestions(questions) {
 $('interview-prep-results').replaceChildren(...questions.map(item => {
  const row = node('li', undefined, 'record');
  row.append(node('strong', item.question));
  if (!hostedDemo) row.append(button(interviewText('Practise this question','Practicar esta pregunta'),
   () => practiceInterviewQuestion(item.question)));
  if (item.focus) row.append(node('p', item.focus));
  if (item.example) row.append(node('p', interviewText('Your example: ','Tu ejemplo: ') + item.example));
  else if (!hostedDemo) row.append(node('p', interviewText('Add an example if you have one.',
   'Añade un ejemplo si cuentas con uno.'), 'muted'));
  return row;
 }));
}

// Recheck the stored application and round and collect only the text visible in this dialog.
function currentInterviewBrief() {
 const job = state.jobs.find(item => item.id === interviewPrepTarget?.jobId);
 const round = (state.interviewRounds || []).find(item => item.id === interviewPrepTarget?.roundId && item.jobId === job?.id);
 if (!job || !round) return null;
 const vacancy = $('interview-prep-vacancy').value.trim();
 const language = interviewPrepLanguage.read();
 const examples = $('interview-prep-evidence').value.split('\n').map(line => line.trim()).filter(Boolean);
 if (!vacancy || language === null || examples.length > 12 || examples.some(line => line.length > 400)) return null;
 return {role: job.role.slice(0,160), round: round.name, vacancy,
  language: language || (interviewSpanish ? 'Spanish' : 'English'), examples};
}

// Limit the manual handoff to the same reviewed inputs or generated practice suggestions.
function buildInterviewPracticeBrief(brief, questions = []) {
 return [
  'Act as an interviewer and ask one question at a time in the requested language. Use the vacancy and interview round. Use verified examples as supplied. Ask follow-up questions before suggesting improvements.',
  JSON.stringify(brief, null, 2),
  ...(questions.length ? ['Suggested practice questions:', ...questions.map(item => [item.question,item.focus,item.example].filter(Boolean).join('\n'))] : [])
 ].join('\n\n');
}

// Run only in the personal edition and discard results when the dialog is closed or reopened.
interviewPrepForm.onsubmit = async event => {
 event.preventDefault();
 if (hostedDemo || interviewPrepRequest) return;
 const brief = currentInterviewBrief();
 const status = $('interview-prep-status');
 if (!brief) {
  status.textContent = interviewText('Add the vacancy requirements and use up to 12 short examples.',
   'Añade los requisitos de la vacante y un máximo de 12 ejemplos breves.');
  return;
 }
 const request = new AbortController();
 interviewPrepRequest = request;
 resetInterviewPractice();
 $('interview-prep-generate').disabled = true;
 $('interview-prep-results').replaceChildren();
 interviewPracticeBrief = '';
 status.textContent = interviewText('Preparing questions with Qwen…','Qwen está preparando las preguntas…');
 try {
  const response = await fetch('/api/local-ai/interview-prep', {
   method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify(brief), signal: request.signal
  });
  if (response.status === 404 || response.status === 501) throw Error('launcher');
  if (!response.ok) throw Error('model');
  const result = await response.json();
  if (interviewPrepRequest !== request || !interviewPrepDialog.open) return;
  if (JSON.stringify(currentInterviewBrief()) !== JSON.stringify(brief)) {
   status.textContent = interviewText('The inputs changed. Prepare a new set of questions.',
    'Los datos han cambiado. Genera nuevas preguntas.');
   return;
  }
  renderInterviewQuestions(result.questions);
  interviewPracticeBrief = buildInterviewPracticeBrief(brief, result.questions);
  status.textContent = interviewText('Practice suggestions. Review them before using them.',
   'Son sugerencias de práctica. Revísalas antes de usarlas.');
 } catch (error) {
  if (interviewPrepRequest !== request || !interviewPrepDialog.open) return;
  status.textContent = error.message === 'launcher'
   ? interviewText('Open Lodestar using its launcher to use Qwen.', 'Abre Lodestar con el iniciador para usar Qwen.')
   : interviewText('Check that Ollama and Qwen are running, then try again.', 'Comprueba que Ollama y Qwen estén en marcha y vuelve a intentarlo.');
 } finally {
  if (interviewPrepRequest === request) {
   interviewPrepRequest = null;
   $('interview-prep-generate').disabled = false;
  }
 }
};

// Keep the generated brief from being copied against revised inputs.
interviewPrepForm.oninput = () => {
 resetInterviewPractice();
 interviewPracticeBrief = '';
 $('interview-prep-results').replaceChildren();
 $('interview-prep-output').hidden = true;
};
$('interview-prep-use-cv').onclick = () => {
 const input = $('interview-prep-evidence');
 const entered = input.value.split('\n').map(line => line.trim()).filter(Boolean);
 const available = approvedInterviewExamples(interviewPrepTarget?.jobId).filter(line => !entered.includes(line));
 input.value = [...entered, ...available.slice(0, Math.max(0, 12 - entered.length))].join('\n');
 interviewPrepForm.oninput();
};

// Copy to the clipboard only after an explicit click. Offer selectable text if it fails.
$('interview-prep-copy').onclick = async () => {
 if (hostedDemo) return;
 const brief = currentInterviewBrief();
 if (!brief) {
  $('interview-prep-status').textContent = interviewText('Add the vacancy requirements and check your examples.',
   'Añade los requisitos de la vacante y revisa los ejemplos.');
  return;
 }
 const output = $('interview-prep-brief');
 output.value = interviewPracticeBrief || buildInterviewPracticeBrief(brief);
 try {
  await navigator.clipboard.writeText(output.value);
  $('interview-prep-status').textContent = interviewText('Practice brief copied.', 'Resumen copiado.');
 } catch {
  $('interview-prep-output').hidden = false;
  output.select();
 }
};

interviewPrepDialog.addEventListener('close', () => {
 resetInterviewPractice();
 interviewPrepRequest?.abort();
 interviewPrepRequest = null;
 $('interview-prep-generate').disabled = false;
});
