import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {createContext, runInContext} from 'node:vm';

const client = new URL('../client/', import.meta.url);

// Exercise the real control handlers without using the user's microphone or browser preferences.
function openDictation(Recognition) {
 const elements = {};
 const button = elements['interview-answer-dictate'] = {};
 const status = elements['interview-dictation-status'] = {};
 const answer = {value: 'Existing answer.', focus(){this.focused = true;}};
 const context = createContext({
  $: id => elements[id],
  SpeechRecognition: Recognition,
  hostedDemo: false,
  interviewText: english => english,
  interviewAnswerForm: {hidden: false},
  interviewAnswerInput: answer,
  currentInterviewBrief: () => ({language: 'Spanish'}),
  clearInterviewFeedback(){}
 });
 for (const script of ['writing-languages.js','interview-dictation.js']) {
  runInContext(readFileSync(new URL(script, client), 'utf8'), context);
 }
 return {button, status, answer, context};
}

test('dictation requires a user action for both language setup and local listening', async () => {
 let availability = 'downloadable';
 let registration;
 let installs = 0;
 let starts = 0;
 class LocalRecognition {
  processLocally = false;
  static available(options) {
   assert.equal(options.processLocally, true);
   assert.equal(options.langs[0], 'es-ES');
   return availability;
  }
  static install(options) {
   assert.equal(options.processLocally, true);
   installs++;
   availability = 'available';
   return true;
  }
  start() {
   assert.equal(this.processLocally, true);
   registration = this;
   starts++;
  }
  stop() { this.onend(); }
 }
 const {button, answer, context} = openDictation(LocalRecognition);
 assert.equal(context.interviewSpeechLanguage('en-GB'), 'en-GB');
 await button.onclick();
 assert.equal(button.textContent, 'Set up dictation language');
 assert.equal(installs, 0);
 await button.onclick();
 assert.equal(installs, 1);
 assert.equal(starts, 0);
 await button.onclick();
 assert.equal(starts, 1);
 assert.equal(context.interviewDictationPending(), true);
 const partial = Object.assign([{transcript: 'not final'}], {isFinal: false});
 const final = Object.assign([{transcript: 'We shipped on time.'}], {isFinal: true});
 registration.onresult({resultIndex: 0, results: [partial]});
 assert.equal(answer.value, 'Existing answer.');
 registration.onresult({resultIndex: 0, results: [final]});
 registration.onresult({resultIndex: 0, results: [final]});
 assert.equal(answer.value, 'Existing answer. We shipped on time.');
 await button.onclick();
 assert.equal(context.interviewDictationPending(), false);
 assert.equal(button.textContent, 'Dictate answer');
});

test('unsupported browsers focus the answer and never start remote recognition', async () => {
 class RemoteRecognition {
  start() { assert.fail('cloud speech recognition must never start'); }
 }
 const {button, status, answer} = openDictation(RemoteRecognition);
 await button.onclick();
 assert.equal(answer.focused, true);
 assert.match(status.textContent, /system dictation shortcut/);
});

test('closing or changing the question aborts speech and discards late results', async () => {
 let registration;
 let aborted = false;
 class LocalRecognition {
  static available() { return 'available'; }
  processLocally = false;
  start() { registration = this; }
  abort() { aborted = true; }
 }
 const {button, answer, context} = openDictation(LocalRecognition);
 await button.onclick();
 context.resetInterviewDictation();
 registration.onresult({resultIndex: 0, results: [Object.assign([{transcript:'Late speech.'}], {isFinal: true})]});
 assert.equal(aborted, true);
 assert.equal(answer.value, 'Existing answer.');
 assert.equal(context.interviewDictationPending(), false);
});
