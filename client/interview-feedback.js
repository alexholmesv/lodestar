'use strict';

// Rate only the selected practice answer. Draft answers and ratings live in this dialog.
const interviewAnswerForm = $('interview-answer-form');
const interviewAnswerInput = $('interview-answer-text');
const interviewRatingButton = $('interview-answer-rate');
const interviewRatingStatus = $('interview-answer-status');
let selectedPracticeQuestion;
let answerRatingRequest;

const interviewRatingLabels = {
 relevance: ['Relevance', 'Pertinencia'],
 structure: ['Structure', 'Estructura'],
 ownership: ['Your actions and reasoning', 'Tus acciones y decisiones'],
 outcome: ['Outcome or success check', 'Resultado o criterio de éxito']
};

const interviewCheckLabels = {
 addressesTopic: ['Name the issue or situation.', 'Identifica la situación concreta.'],
 answersMainAsk: ['Answer the main question directly.', 'Responde directamente a la pregunta.'],
 setsContext: ['Give enough context to follow your answer.', 'Da el contexto necesario para entender tu respuesta.'],
 linksSteps: ['Connect the situation to your decision or conclusion.', 'Vincula la situación con tu decisión o conclusión.'],
 statesOwnAction: ['Say what you personally did or would do.', 'Explica qué hiciste o harías tú.'],
 explainsReasoning: ['Explain why you chose that approach.', 'Explica por qué elegiste ese enfoque.'],
 statesOutcome: ['State the outcome you achieved or would aim for.', 'Indica el resultado que lograste o buscarías.'],
 makesItVerifiable: ['Show how you knew it worked or how you would check.', 'Explica cómo supiste que funcionó o cómo lo comprobarías.']
};

// Explain how to read the same rubric in either interface language.
function localizeInterviewFeedback() {
 const labels = {
  'interview-answer-title': 'Practica tu respuesta',
  'interview-answer-label': 'Tu respuesta',
  'interview-answer-rate': 'Valorar con IA',
  'interview-answer-rubric': 'Pertinencia, estructura, acciones y resultado. Cada criterio vale de 0 a 2. La valoración sirve para practicar.',
  'interview-answer-scale': '0 = ausente · 1 = parcial · 2 = claro y concreto'
 };
 if (interviewSpanish) for (const [id, label] of Object.entries(labels)) $(id).textContent = label;
}
localizeInterviewFeedback();

// Cancel in-flight feedback when the question, answer or interview changes.
function clearInterviewFeedback() {
 answerRatingRequest?.abort();
 answerRatingRequest = null;
 interviewRatingButton.disabled = false;
 interviewRatingStatus.textContent = '';
 $('interview-answer-results').replaceChildren();
}

// Open the next answer inline and give focus to its textarea.
function practiceInterviewQuestion(question) {
 resetInterviewDictation();
 clearInterviewFeedback();
 selectedPracticeQuestion = question;
 interviewAnswerInput.value = '';
 $('interview-answer-question').textContent = question;
 interviewAnswerForm.hidden = false;
 interviewAnswerInput.focus();
}

// Forget the answer when leaving the selected question or closing the parent dialog.
function resetInterviewPractice() {
 resetInterviewDictation();
 clearInterviewFeedback();
 selectedPracticeQuestion = undefined;
 interviewAnswerInput.value = '';
 interviewAnswerForm.hidden = true;
}

// Keep evidence and feedback readable and render all model text as plain text.
function renderInterviewRating({ratings, total, maximum}) {
 interviewRatingStatus.textContent = interviewText('Practice score ', 'Puntuación de práctica ') + total + '/' + maximum;
 $('interview-answer-results').replaceChildren(...ratings.map(row => {
  const block = node('li', undefined, 'record');
  block.append(node('strong', interviewText(...interviewRatingLabels[row.criterion]) + ' · ' + row.score + '/2'));
  for (const [check, excerpt] of Object.entries(row.evidence)) {
   const label = interviewText(...interviewCheckLabels[check]);
   block.append(node('p', (excerpt ? interviewText('Shown · ', 'Presente · ') : interviewText('Try · ', 'Prueba · ')) + label));
   if (excerpt) block.append(node('blockquote', excerpt));
  }
  return block;
 }));
}

// Submit one explicit local request and discard feedback for a changed answer.
interviewAnswerForm.onsubmit = async event => {
 event.preventDefault();
 if (hostedDemo || answerRatingRequest || !selectedPracticeQuestion) return;
 if (interviewDictationPending()) {
  interviewRatingStatus.textContent = interviewText('Stop dictation and review the transcript before rating.',
   'Detén el dictado y revisa la transcripción antes de valorar.');
  return;
 }
 const brief = currentInterviewBrief();
 const answer = interviewAnswerInput.value.trim();
 if (!brief || !answer || answer.length > 3000) {
  interviewRatingStatus.textContent = interviewText('Enter an answer of up to 3,000 characters.', 'Escribe una respuesta de hasta 3000 caracteres.');
  return;
 }
 const request = new AbortController();
 answerRatingRequest = request;
 interviewRatingButton.disabled = true;
 $('interview-answer-results').replaceChildren();
 interviewRatingStatus.textContent = interviewText('Reviewing your answer…', 'Revisando tu respuesta…');
 try {
  const response = await fetch('/api/local-ai/interview-feedback', {
   method: 'POST', headers: {'Content-Type': 'application/json'}, signal: request.signal,
   body: JSON.stringify({question:selectedPracticeQuestion, answer, vacancy:brief.vacancy, language:brief.language})
  });
  if (!response.ok) throw Error(response.status === 404 || response.status === 501 ? 'launcher' : 'rating');
  const result = await response.json();
  if (answerRatingRequest === request && interviewPrepDialog.open) renderInterviewRating(result);
 } catch (error) {
  if (answerRatingRequest !== request || !interviewPrepDialog.open) return;
  interviewRatingStatus.textContent = error.message === 'launcher'
   ? interviewText('Open Lodestar using its launcher to get feedback.', 'Abre Lodestar con el iniciador para obtener una valoración.')
   : interviewText('Could not rate this answer. Check your local AI setup and try again.',
    'No se ha podido valorar la respuesta. Comprueba la configuración de la IA local y vuelve a intentarlo.');
 } finally {
  if (answerRatingRequest === request) {
   answerRatingRequest = null;
   interviewRatingButton.disabled = false;
  }
 }
};

// Hide stale scores as soon as the user begins another attempt.
interviewAnswerInput.oninput = clearInterviewFeedback;
