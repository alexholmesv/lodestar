import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createContext, runInContext } from 'node:vm';

const url = new URL('../client/workspace-backup.js', import.meta.url);
const parser = createContext();
runInContext(readFileSync(new URL('../client/cv-answers.js', import.meta.url), 'utf8'), parser);
runInContext(readFileSync(new URL('../client/profile-history.js', import.meta.url), 'utf8'), parser);
runInContext(readFileSync(new URL('../client/application-events.js', import.meta.url), 'utf8'), parser);
runInContext(readFileSync(new URL('../client/interview-rounds.js', import.meta.url), 'utf8'), parser);
runInContext(readFileSync(url, 'utf8'), parser);
const { parseWorkspaceBackup, backupJSON, restoreWorkspaceBackup } = parser;
const schemas = {
  recruiters: [['company','Agency','text',true],['portal','Application URL','url']],
  jobs: [['role','Role','text',true]],
  variants: [['body','CV text','text',true]]
};
const sample = () => ({
  recruiters: [{id:'agency',company:'Example Agency'}],
  jobs: [{id:'job',role:'Product Lead',listingApproval:'reviewed'}],
  variants: [{id:'variant',body:'Fictional CV'}],
  packs: [{id:'pack',data:{role:'Product Lead',company:'Example Agency',audience:'recruiter'},
    text:{email:'Email draft',letter:'Letter draft',cv:'CV draft'},reviews:{cv:'approved'},approved:'snapshot'}]
});

test('legacy backups restore without a form URL and imported approvals are cleared', () => {
  const restored = parseWorkspaceBackup(JSON.stringify(sample()), 'sample', schemas);
  assert.equal(restored.recruiters[0].company, 'Example Agency');
  assert.equal(restored.packs[0].text.cv, 'CV draft');
  assert.equal(restored.packs[0].approved, null);
  assert.equal(Object.keys(restored.packs[0].reviews).length, 0);
  assert.equal(restored.jobs[0].listingApproval, undefined);
});

test('empty custom workspaces round-trip and cannot be imported into sample mode', () => {
  const personal = {recruiters:[],jobs:[],variants:[],packs:[],
    candidateProfile:{name:'Riley Chen',email:'riley@example.test',background:'Coordinated research.'}};
  const text = backupJSON(personal, 'custom');
  const decoded = parseWorkspaceBackup(text, 'custom', schemas);
  assert.deepEqual(JSON.parse(JSON.stringify(decoded)), personal);
  assert.throws(() => parseWorkspaceBackup(text, 'sample', schemas), /same workspace mode/);
});

test('work and education history survives backup with original date precision', () => {
  const personal = {recruiters:[],jobs:[],variants:[],packs:[],candidateProfile:{
    name:'Riley Chen',email:'riley@example.test',background:'Coordinated research.',history:{
      work:[{title:'Delivery Lead',employer:'Example Studio',start:'2022-05',end:'',description:'Coordinated releases'}],
      education:[{institution:'Example University',qualification:'BSc',field:'Computing',start:'2014',end:'2018'}]
    }
  }};
  const restored = parseWorkspaceBackup(backupJSON(personal, 'custom'), 'custom', schemas);
  assert.deepEqual(JSON.parse(JSON.stringify(restored)), personal);
  personal.candidateProfile.history.work[0].start = '2022-13';
  assert.throws(() => parseWorkspaceBackup(backupJSON(personal, 'custom'), 'custom', schemas), /invalid work or education history/);
});

test('invalid data is rejected before replacement', () => {
  for(const candidate of [
    {...sample(), backupVersion:99},
    {...sample(), packs:[null]},
    {...sample(), packs:[{...sample().packs[0],text:{cv:42}}]},
    {...sample(), recruiters:[sample().recruiters[0],sample().recruiters[0]]},
    {...sample(), candidateProfile:{name:123}}
  ]){
    assert.throws(() => parseWorkspaceBackup(JSON.stringify(candidate), 'sample', schemas));
  }
});

test('a failed storage write leaves the current workspace in place', () => {
  const before = sample();
  const candidate = parseWorkspaceBackup(JSON.stringify({...sample(),recruiters:[]}), 'sample', schemas);
  let current = before;
  const replace = next => { current = next; };
  assert.equal(restoreWorkspaceBackup(candidate, () => false, replace), false);
  assert.equal(current, before);
  assert.equal(restoreWorkspaceBackup(candidate, next => next === candidate, replace), true);
  assert.equal(current, candidate);
});

test('older backups acquire an empty company index and never import refresh opt-in', () => {
  const fullSchemas = {...schemas,companies:[['name','Company','text',true]]};
  const old = parseWorkspaceBackup(JSON.stringify(sample()), 'sample', fullSchemas);
  assert.equal(old.companies.length, 0);
  const recent = {...sample(),autoRefreshPriority:true,
    companies:[{id:'employer',name:'Example Studio',priorityFeed:{matches:[]},boardCheck:{slug:'old'}}]};
  const restored = parseWorkspaceBackup(backupJSON(recent, 'sample'), 'sample', fullSchemas);
  assert.equal(restored.companies[0].name, 'Example Studio');
  assert.equal(restored.companies[0].priorityFeed, undefined);
  assert.equal(restored.companies[0].boardCheck, undefined);
  assert.equal(restored.autoRefreshPriority, undefined);
});

test('backups preserve saved answers and reject duplicate answer IDs', () => {
  const fact = {id:'fact',question:'What changed?',answer:'Reduced delays by 10%.'};
  const source = {...sample(),cvAnswers:[fact]};
  const restored = parseWorkspaceBackup(backupJSON(source,'sample'),'sample',schemas);
  assert.deepEqual({...restored.cvAnswers[0]},fact);
  assert.throws(() => parseWorkspaceBackup(
    backupJSON({...source,cvAnswers:[fact,fact]},'sample'),'sample',schemas
  ), /invalid saved CV answers/);
});

test('application activity survives a backup round-trip and rejects invalid dates', () => {
 const data = sample();
 const reply = {id: 'reply-1', jobId: 'job', kind: 'employer-reply', date: '2026-12-03', note: 'Asked for a call'};
 data.applicationEvents = [reply];
 assert.deepEqual(JSON.parse(JSON.stringify(parseWorkspaceBackup(backupJSON(data, 'sample'), 'sample', schemas).applicationEvents)), [reply]);
 reply.date = '2026-02-30';
 assert.throws(() => parseWorkspaceBackup(backupJSON(data, 'sample'), 'sample', schemas), /invalid application activity/);
});

test('private exports restore in the installed personal workspace and retain sent history', () => {
  const data = sample();
  data.directoryUpdated = true;
  data.namedDirectoryUpdated = true;
  data.packs[0].sentId = 'historic-receipt';
  data.outlookLinks = [{recruiterId:'agency'}];
  data.recruiterReplies = [
    {id:'manual-reply', recruiterId:'agency', note:'Follow up next week.'},
    {id:'gmail-' + 'a'.repeat(64), recruiterId:'agency'}
  ];
  const text = JSON.stringify(data);
  assert.throws(() => parseWorkspaceBackup(text, 'custom', schemas), /same workspace mode/);
  assert.throws(() => parseWorkspaceBackup(text, 'sample', schemas, {allowPrivate:true}), /same workspace mode/);
  const restored = parseWorkspaceBackup(text, 'custom', schemas, {allowPrivate:true});
  assert.equal(restored.packs[0].sentId, 'historic-receipt');
  assert.equal(restored.packs[0].text.cv, 'CV draft');
  assert.equal(restored.packs[0].approved, null);
  assert.equal(restored.outlookLinks, undefined);
  assert.deepEqual(Array.from(restored.recruiterReplies, event => event.id), ['manual-reply']);
});
