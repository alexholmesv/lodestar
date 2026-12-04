import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {createContext, runInContext} from 'node:vm';

const client = new URL('../client/', import.meta.url);

// Load the same browser scripts used by the private workspace with a small DOM stand-in.
function workspaceContext(globals, files) {
 const context = createContext(globals);
 for (const file of files) runInContext(readFileSync(new URL(file, client), 'utf8'), context);
 return context;
}

const employerReply = {id: 'reply-1', jobId: 'job-1', kind: 'employer-reply', date: '2026-12-03', note: ''};

test('replies keep independent histories and count only unique submitted applications with an employer reply', () => {
 const context = workspaceContext({}, ['application-events.js', 'interview-rounds.js', 'dashboard.js']);
 const later = {...employerReply, id: 'reply-2', date: '2026-12-04'};
 const workspace = {
  recruiters: [{id: 'agency', stage: 'Replied'}],
  jobs: [{id: 'job-1', stage: 'Closed', applicationRecorded: true}, {id: 'job-2', stage: 'Applied'},
   {id: 'job-3', stage: 'Saved'}],
  applicationEvents: [employerReply, later, {...later, id: 'reply-3', jobId: 'job-2', kind: 'candidate-reply'},
   {...later, id: 'reply-4', jobId: 'job-3'}]
 };
 assert.deepEqual(Array.from(context.applicationReplyHistory(workspace, 'job-1'), event => event.id), ['reply-2', 'reply-1']);
 const totals = context.dashboardTotals(workspace);
 assert.deepEqual([totals.applied, totals.applicationReplies, totals.replied], [2, 1, 1]);
 assert.equal(context.validApplicationEvents(workspace.applicationEvents), true);
 assert.equal(context.validApplicationEvents(undefined), true);
 assert.equal(context.validApplicationEvents([employerReply, employerReply]), false);
 assert.equal(context.validApplicationEvents([{...employerReply, date: '2026-02-30'}]), false);
 assert.equal(context.validApplicationEvents([{...employerReply, kind: 'toString'}]), false);
});

test('recording a reply through the activity dialog saves the note without changing the application stage', () => {
 const job = {id: 'job-1', role: 'Product Lead', company: 'Example Studio', stage: 'Applied'};
 const state = {jobs: [job]};
 let saved = 0;
 const elements = {
  'application-activity': {showModal(){this.open = true;}},
  'application-reply-form': {reset(){}, elements: {kind: {value: 'employer-reply'}, date: {}, note: {value: ' A call next week. '}}},
  'application-activity-events': {replaceChildren(...events){this.events = events;}}
 };
 const context = workspaceContext({
  $: id => elements[id] ??= {},
  state, applicationInHistory: record => record.stage === 'Applied',
  previewSetup: {profile: {locale: 'es'}},
  node: (_tag, textContent) => ({textContent, append(){}}),
  uid: () => 'reply-1', save: () => {saved++; return true;}
 }, ['application-events.js', 'application-activity.js']);
 assert.equal(context.applicationActivityLabel(), 'Actividad de la candidatura');
 context.openApplicationActivity(job);
 elements['application-reply-form'].elements.date.value = '2026-12-03';
 elements['application-reply-form'].onsubmit({preventDefault(){}});
 assert.equal(saved, 1);
 assert.equal(job.stage, 'Applied');
 assert.deepEqual({...state.applicationEvents[0]}, {...employerReply, note: 'A call next week.'});
 assert.equal(elements['application-activity-events'].events.length, 1);
 state.jobs.length = 0;
 elements['application-reply-form'].onsubmit({preventDefault(){}});
 assert.equal(saved, 1);
});
