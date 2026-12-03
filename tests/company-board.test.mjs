import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createContext, runInContext } from 'node:vm';

const client = new URL('../client/', import.meta.url);

test('company feed records only successful checks against the current board', async () => {
  const company = {id:'agency',name:'Example Studio',board:'example'};
  const elements = new Map(['scan-form','scan-status','scan-results','opportunity-scan-results'].map(id=>[id,{replaceChildren(){}}]));
  let response = {ok:true,json:async()=>({jobs:[]})};
  let saved = 0;
  let requested;
  const context = createContext({
    URL, AbortSignal, $:id=>elements.get(id), state:{companies:[company],jobs:[]},
    getSearchProfile:()=>({role:'Designer'}), save:()=>{saved++;},
    fetch:async url=>{requested=url;return response;}
  });
  for(const name of ['target-companies.js','greenhouse-board.js']){
    runInContext(readFileSync(new URL(name,client),'utf8'),context);
  }
  assert.equal(context.greenhouseBoardSlug('https://job-boards.greenhouse.io/Example/jobs/42'),'example');
  assert.equal(context.greenhouseBoardSlug('https://boards-api.greenhouse.io/v1/boards/example/jobs'),'example');
  assert.equal(context.greenhouseBoardSlug('https://boards-api.greenhouse.io/no/boards/example/jobs'),'');
  assert.equal(context.greenhouseBoardSlug('https://boards.greenhouse.io.example.test/example'),'');
  const button = {};
  await context.scanGreenhouseBoard('example',button,company);
  assert.equal(requested,'https://boards-api.greenhouse.io/v1/boards/example/jobs?content=true');
  assert.equal(saved,1);
  assert.equal(company.boardCheck.slug,'example');
  assert.ok(Date.parse(company.boardCheck.checkedAt));
  assert.equal(context.careersFeed('https://jobs.ashbyhq.com/Example').provider,'ashby');
  assert.equal(context.careersFeed('https://jobs.ashbyhq.com.evil.test/Example'),null);
  const previous = company.boardCheck;

  response = {ok:false,status:503};
  await context.scanGreenhouseBoard('example',button,company);
  assert.equal(company.boardCheck,previous);
  assert.match(elements.get('scan-status').textContent,/previous successful check is unchanged/);
  assert.equal(button.disabled,false);

  response = {ok:true,json:async()=>{company.board='different';return {jobs:[]};}};
  await context.scanGreenhouseBoard('example',button,company);
  assert.equal(saved,1);
  assert.equal(company.boardCheck,previous);
});

test('Ashby shows only listed roles and keeps the separate employer application URL', async () => {
  const role = {title:'Service Designer',location:'London',isListed:true,descriptionPlain:'Fictional description',
    jobUrl:'https://jobs.ashbyhq.com/example/role',applyUrl:'https://jobs.ashbyhq.com/example/role/application'};
  const elements = new Map(['scan-form','scan-status','scan-results','opportunity-scan-results'].map(id=>[id,{replaceChildren(){},append(row){this.row=row;}}]));
  const element = () => ({append(...children){this.children=children;}});
  let prepared;
  const context = createContext({
    URL, AbortSignal, $:id=>elements.get(id), state:{companies:[],jobs:[]}, node:element, link:element,
    formURL:value=>value||'', getSearchProfile:()=>({role:'Designer'}), matchSearchProfile:()=>({matches:true}),
    classifySponsorship:()=>({sponsor:'Unknown'}), button:(_label,click)=>({click}),
    edit:(_kind,record)=>{prepared=record;},
    fetch:async url=>{
      assert.equal(url,'https://api.ashbyhq.com/posting-api/job-board/example');
      return {ok:true,json:async()=>({jobs:[role,{...role,isListed:false}]})};
    }
  });
  for(const name of ['target-companies.js','greenhouse-board.js']){
    runInContext(readFileSync(new URL(name,client),'utf8'),context);
  }
  await context.scanCareersFeed(context.careersFeed('https://jobs.ashbyhq.com/example'),{});
  assert.match(elements.get('scan-status').textContent,/1 potential matches across 2/);
  elements.get('scan-results').row.children[1].click();
  assert.equal(prepared.url,role.jobUrl);
  assert.equal(prepared.officialUrl,role.applyUrl);
  assert.equal(prepared.market,'United Kingdom');
  assert.equal(prepared.sponsor,'Unknown');
});
