'use strict';

// Write final on-device speech results into the existing Interview Studio answer box.
const interviewDictateButton = $('interview-answer-dictate');
const interviewDictationStatus = $('interview-dictation-status');
let dictationSession;
let dictationPack;

// Map the practice language to a speech tag. Preserve custom regional tags when supplied.
function interviewSpeechLanguage(name) {
 const base = Object.keys(writingLanguages).find(code => writingLanguages[code].toLowerCase() === name?.toLowerCase());
 if (!base && !/^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/i.test(name || '')) return '';
 try {
  const language = new Intl.Locale(base || name);
  return language.region ? language.toString() : [language.language, language.maximize().region].filter(Boolean).join('-');
 } catch {
  return '';
 }
}

// Update the visible action and status together as the browser changes state.
function showInterviewDictation(action, status = '', busy = false) {
 const labels = {
  start: ['Dictate answer', 'Dictar respuesta'],
  stop: ['Stop dictation', 'Detener dictado'],
  install: ['Set up dictation language', 'Configurar idioma del dictado']
 };
 interviewDictateButton.textContent = interviewText(...labels[action]);
 interviewDictateButton.disabled = busy;
 interviewDictationStatus.textContent = status;
}

// Stop the microphone and ignore callbacks from a previous question or closed dialog.
function resetInterviewDictation() {
 const recognition = dictationSession?.recognition;
 dictationSession = undefined;
 dictationPack = undefined;
 recognition?.abort();
 showInterviewDictation('start');
}

// Keep unsupported browser paths text-only and put focus where system dictation writes.
function useSystemInterviewDictation() {
 showInterviewDictation('start', interviewText(
  'On-device dictation is unavailable here. You can use your system dictation shortcut in the answer box.',
  'El dictado local no está disponible aquí. Puedes usar el atajo de dictado de tu sistema en el campo de respuesta.'));
 interviewAnswerInput.focus();
}

// Apply each final result at most once while preserving text the user already entered.
function appendInterviewTranscript(session, event) {
 const chunks = [];
 for (let index = Math.max(event.resultIndex, session.nextResult); index < event.results.length; index++) {
  if (!event.results[index].isFinal) break;
  session.nextResult = index + 1;
  const text = event.results[index][0]?.transcript?.trim();
  if (text) chunks.push(text);
 }
 if (!chunks.length) return;
 const separator = /^(zh|ja|th|lo|km|my)-/.test(session.lang) ? '' : ' ';
 const value = interviewAnswerInput.value;
 const prefix = value && !/\s$/.test(value) ? separator : '';
 interviewAnswerInput.value = value + (prefix + chunks.join(separator)).slice(0, Math.max(0, 3000 - value.length));
 clearInterviewFeedback();
 if (interviewAnswerInput.value.length >= 3000) session.recognition.stop();
}

// Open the microphone only for a browser recognizer that enforces local processing.
function startInterviewDictation(session, Recognition) {
 const recognition = new Recognition();
 if (!('processLocally' in recognition)) return useSystemInterviewDictation();
 recognition.processLocally = true;
 if (recognition.processLocally !== true) return useSystemInterviewDictation();
 session.recognition = recognition;
 session.nextResult = 0;
 recognition.lang = session.lang;
 recognition.continuous = true;
 recognition.interimResults = false;
 recognition.onstart = () => {
  if (dictationSession === session) showInterviewDictation('stop', interviewText('Listening on this device…', 'Escuchando en este dispositivo…'));
 };
 recognition.onresult = event => {
  if (dictationSession === session) appendInterviewTranscript(session, event);
 };
 recognition.onerror = event => {
  if (dictationSession !== session) return;
  session.failure = ['not-allowed','service-not-allowed','audio-capture'].includes(event.error)
   ? interviewText('Check your browser’s microphone permission or use system dictation.',
    'Revisa el permiso del micrófono en el navegador o usa el dictado del sistema.')
   : interviewText('Dictation stopped. You can try again or edit your answer.',
    'El dictado se detuvo. Puedes volver a intentarlo o editar la respuesta.');
 };
 recognition.onend = () => {
  if (dictationSession !== session) return;
  dictationSession = undefined;
  showInterviewDictation('start', session.failure || interviewText('Review and edit your answer before rating it.',
   'Revisa y edita tu respuesta antes de valorarla.'));
 };
 session.started = true;
 recognition.start();
 showInterviewDictation('stop', interviewText('Starting on-device dictation…', 'Iniciando el dictado en el dispositivo…'));
}

// Setup is a separate click so downloading a language never starts the microphone.
interviewDictateButton.onclick = async () => {
 if (hostedDemo || interviewAnswerForm.hidden) return;
 if (dictationSession?.started) {
  showInterviewDictation('stop', interviewText('Finishing dictation…', 'Terminando el dictado…'), true);
  dictationSession.recognition.stop();
  return;
 }
 if (dictationSession) return;

 const Recognition = globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition;
 const lang = interviewSpeechLanguage(currentInterviewBrief()?.language);
 if (!lang || typeof Recognition?.available !== 'function') return useSystemInterviewDictation();

 const session = {lang};
 dictationSession = session;
 const options = {langs:[lang], processLocally:true, quality:'dictation'};
 try {
  if (dictationPack === lang) {
   showInterviewDictation('install', interviewText('Setting up the language on this device…', 'Configurando el idioma en este dispositivo…'), true);
   const installed = await Recognition.install(options);
   if (dictationSession !== session) return;
   dictationPack = undefined;
   if (!installed) return useSystemInterviewDictation();
   showInterviewDictation('start', interviewText('Language ready. Choose Dictate answer to start.',
    'Idioma listo. Pulsa Dictar respuesta para empezar.'));
   return;
  }

  showInterviewDictation('start', interviewText('Checking on-device dictation…', 'Comprobando el dictado local…'), true);
  const availability = await Recognition.available(options);
  if (dictationSession !== session) return;
  if (availability === 'available') return startInterviewDictation(session, Recognition);
  if (['downloadable','downloading'].includes(availability) && typeof Recognition.install === 'function') {
   dictationPack = lang;
   showInterviewDictation('install', interviewText('Your browser needs a language pack. Setup does not use your microphone.',
    'El navegador necesita un paquete de idioma. La configuración no usa el micrófono.'));
   return;
  }
  useSystemInterviewDictation();
 } catch {
  if (dictationSession === session) {
   session.started = false;
   dictationPack = undefined;
   useSystemInterviewDictation();
  }
 } finally {
  if (dictationSession === session && !session.started) dictationSession = undefined;
 }
};

// Tell the rating handler when to wait for the remaining speech transcript.
function interviewDictationPending() {
 return Boolean(dictationSession?.started);
}

showInterviewDictation('start');
