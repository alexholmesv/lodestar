import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createContext, runInContext } from 'node:vm';

const context=createContext();
runInContext(readFileSync(new URL('../client/interview-rounds.js', import.meta.url),'utf8'),context);
runInContext(readFileSync(new URL('../client/dashboard.js', import.meta.url),'utf8'),context);

test('dashboard counts unique records and preserves milestones after closing',()=>{
 const closedJob={id:'closed',stage:'Closed'};
 context.recordDashboardProgress('jobs',{stage:'Interview'},closedJob);
 const closedRecruiter={id:'closed',stage:'Closed'};
 context.recordDashboardProgress('recruiters',{stage:'Replied'},closedRecruiter);
 const workspace={
  jobs:[{id:'open',stage:'Saved'},{id:'removed',stage:'Drafting',sourceCheck:'Closed or removed'},
   {id:'sent',stage:'Drafting'},{id:'applied',stage:'Applied'},
   {id:'offer',stage:'Offer'},{id:'interview',stage:'Interview'},closedJob],
  recruiters:[{id:'waiting',stage:'To contact'},{id:'sent',stage:'Drafted'},closedRecruiter],
  packs:[{record:'job:sent',sentId:'one'},{record:'job:sent',sentId:'two'},
   {record:'recruiter:sent',sentId:'three'},{record:'recruiter:sent',sentId:'four'},
   {record:'recruiter:waiting'}]
 };
 assert.deepEqual({...context.dashboardTotals(workspace)},
  {opportunities:1,applied:5,applicationReplies:0,interviews:2,scheduledRounds:0,attendedRounds:0,offers:1,toContact:1,contacted:2,replied:1});
});
