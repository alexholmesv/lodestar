import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createContext, runInContext } from 'node:vm';

const client = new URL('../client/', import.meta.url);

test('the approved application opens the same origin it prepares for autofill', () => {
  const opening = [];
  const job = {id:'job',role:'Product Lead',company:'Example Studio',url:'https://example.test/role',
    officialUrl:'https://careers.example.test/apply',stage:'Saved'};
  const pack = {record:'job:job',portal:job.url};
  const actionList = {replaceChildren(...children){this.children=children;}};
  const dialog = {showModal(){},close(){}};
  const elements = {'apply-actions':actionList,'apply-dialog':dialog};
  const context = createContext({
    URL, $:id=>elements[id]??={}, state:{jobs:[job],packs:[pack]},
    screenPosting:()=>({canApply:true}), isApproved:()=>true, requireCandidateProfile:()=>true, currentCandidateDraft:()=>true,
    button:(label,click)=>({label,click}), node:()=>({}),
    copyAutofillProfile:url=>opening.push(['profile',url]),
    window:{open:(...args)=>opening.push(args)}, renderApplications(){}, notify(){}
  });
  for (const name of ['submission-route.js','application-rules.js','applications.js']){
    runInContext(readFileSync(new URL(name,client),'utf8'),context);
  }
  job.listingApproval=context.listingSnapshot(job);
  const savedApproval = JSON.stringify([job.role,job.company,job.market,job.url,null,null,null,null,job.officialUrl,null]);
  assert.equal(job.listingApproval,savedApproval);
  assert.equal(context.applicationState(job).cv,true);
  context.openApplication(job.id);
  actionList.children[0].click();
  assert.deepEqual(opening, [
    ['profile','https://careers.example.test/apply'],
    ['https://careers.example.test/apply','_blank','noopener,noreferrer']
  ]);
  assert.equal(context.employerFormURL({...job,officialUrl:'http://invalid.example'}),job.url);
  job.description='Changed requirements';
  assert.equal(context.applicationState(job).ready,false);
});

test('application cards prioritise the blocking step and retain completed progress', () => {
  const elements = {};
  const context = createContext({$:id=>elements[id]??={}});
  runInContext(readFileSync(new URL('applications.js',client),'utf8'),context);
  const review = {screen:{canApply:true},listing:true,cv:true,letter:true,ready:true};
  assert.equal(context.nextApplicationAction({...review,screen:{canApply:false}}),'source');
  assert.equal(context.nextApplicationAction({...review,listing:false}),'listing');
  assert.equal(context.nextApplicationAction({...review,letter:false}),'documents');
  assert.equal(context.nextApplicationAction(review),'apply');
  assert.equal(context.applicationInHistory({stage:'Interview'}),true);
  assert.equal(context.applicationInHistory({stage:'Closed',applicationRecorded:true}),true);
  assert.equal(context.applicationInHistory({stage:'Closed'}),false);
});
