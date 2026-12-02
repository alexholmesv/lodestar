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
  for (const name of ['submission-route.js','applications.js']){
    runInContext(readFileSync(new URL(name,client),'utf8'),context);
  }
  job.listingApproval=context.listingSnapshot(job);
  context.openApplication(job.id);
  actionList.children[0].click();
  assert.deepEqual(opening, [
    ['profile','https://careers.example.test/apply'],
    ['https://careers.example.test/apply','_blank','noopener,noreferrer']
  ]);
  assert.equal(context.employerFormURL({...job,officialUrl:'http://invalid.example'}),job.url);
  job.listingApproval=null;
  assert.equal(context.applicationState(job).ready,false);
});
