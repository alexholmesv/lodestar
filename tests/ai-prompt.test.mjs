import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createContext, runInContext } from 'node:vm';

function mockLanguageField(){
  return {value:'',replaceChildren(){},setAttribute(){},focus(){},append(){},add(){}};
}
const languageIds=['ai-document-language','ai-cover-letter-language','ai-recruiter-language'];
const rankingScript=readFileSync(new URL('../client/cv-evidence-ranking.js',import.meta.url),'utf8');
const sourceReviewScript=readFileSync(new URL('../client/cv-source-review.js',import.meta.url),'utf8');
const languageScript=readFileSync(new URL('../client/writing-languages.js',import.meta.url),'utf8');


test('copies only the named role, requirements, and verified experience', async () => {
  const elements = new Proxy({
    'draft-form': {elements:{
      role:{value:'Product Manager'},description:{value:'Prioritise SaaS features'},
      lang:{value:'en'},contact:{value:'do-not-copy@example.test'}
    }},
    'ai-questions':{children:[]},'saved-cv-answers':{},'cv-answer-choice':{},'use-cv-answer':{},'delete-cv-answer':{},'ai-question-import':{},'import-ai-questions':{},
    'ai-document-language':{},'ai-cover-letter-language':{},'ai-recruiter-language':{},'ai-regions':{},
    'ai-experience':{value:'Cut ticket volume by 20%'},
    'ai-prompt-status':{},'ai-prompt-text':{select(){}},'ai-prompt-fallback':{},'copy-ai-prompt':{}
  }, {get(target,id){return target[id] ??= mockLanguageField();}});
  for(const id of languageIds){
    elements[id]=mockLanguageField();
    elements[id+'-custom']=mockLanguageField();
  }
  let copied;
  const context = createContext({
    $:id=>elements[id], Option:class {}, navigator:{clipboard:{writeText:async text=>{copied=text;}}}
  });
  const script = new URL('../client/ai-prompt.js', import.meta.url);
  runInContext(languageScript,context);
  runInContext(sourceReviewScript,context);
  runInContext(rankingScript,context);
  runInContext(readFileSync(script,'utf8'),context);
  elements['ai-document-language'].value='German';
  elements['ai-cover-letter-language'].value='French';
  elements['ai-recruiter-language'].value='__other__';
  elements['ai-recruiter-language'].onchange();
  assert.equal(elements['ai-recruiter-language-custom'].hidden,false);
  elements['ai-recruiter-language-custom'].value='Basque';
  elements['ai-regions'].value='Japan, Spain';
  await elements['copy-ai-prompt'].onclick();
  assert.match(copied,/ask up to three focused questions and stop/);
  assert.match(copied,/Never add unsupported skills/);
  assert.match(copied,/Cut ticket volume by 20%/);
  assert.match(copied,/"documentLanguage": "German"/);
  assert.match(copied,/"coverLetterLanguage": "French"/);
  assert.match(copied,/"outreachLanguage": "Basque"/);
  assert.match(copied,/"regions": "Japan, Spain"/);
  assert.doesNotMatch(copied,/do-not-copy/);
  assert.equal(elements['ai-prompt-fallback'].hidden,true);

  context.navigator.clipboard.writeText=async()=>{throw Error('Unavailable');};
  await elements['copy-ai-prompt'].onclick();
  assert.equal(elements['ai-prompt-text'].value,copied);
  assert.equal(elements['ai-prompt-fallback'].hidden,false);

  const row = (question,answer,omit) => ({querySelector:key=>({
    '[data-question]':{value:question},'[data-answer]':{value:answer},'[data-omit]':{checked:omit}
  })[key]});
  elements['ai-questions'].children=[row('On-time delivery figure?','',false)];
  await elements['copy-ai-prompt'].onclick();
  assert.match(elements['ai-prompt-status'].textContent,/Answer each question/);
  assert.equal(elements['ai-prompt-text'].value,'');
  elements['ai-questions'].children=[
    row('On-time delivery figure?','80%',false),
    row('AutoCAD experience?','Outdated draft claim',true)
  ];
  await elements['copy-ai-prompt'].onclick();
  assert.match(elements['ai-prompt-text'].value,/"verifiedAnswer": "80%"/);
  assert.match(elements['ai-prompt-text'].value,/"omit": true/);
  assert.doesNotMatch(elements['ai-prompt-text'].value,/Outdated draft claim/);

  elements['ai-cover-letter-language'].value='';
  await elements['copy-ai-prompt'].onclick();
  assert.match(elements['ai-prompt-text'].value,/"coverLetterLanguage": "German"/);

  elements['ai-experience'].value='';
  await elements['copy-ai-prompt'].onclick();
  assert.equal(elements['ai-prompt-text'].value,'');
  assert.match(elements['ai-prompt-status'].textContent,/first/);
});


test('saved answers are reused only when selected and remain separate from application edits', async () => {
  const elements = new Proxy({}, {get(target,id){return target[id] ??= mockLanguageField();}});
  const rows = [];
  elements['ai-questions'] = {
    children:rows,
    append:row=>rows.push(row),
    replaceChildren:()=>{rows.length=0;}
  };
  elements['ai-question-template'] = {content:{firstElementChild:{cloneNode(){
    const fields = Object.fromEntries(['question','answer','omit','save-answer','remove']
      .map(key=>['[data-'+key+']',{value:'',checked:false,focus(){}}]));
    return {querySelector:key=>fields[key]};
  }}}};
  elements['cv-answer-choice'] = {
    value:'', replaceChildren(){this.value='';}, add(){}, focus(){}
  };
  elements['draft-form'] = {elements:{
    role:{value:'Product Manager'},description:{value:'Prioritise SaaS features'},lang:{value:'en'}
  }};
  elements['ai-experience'].value='Led delivery of a reporting tool';
  const state = {};
  let copied;
  let writable = true;
  const context = createContext({
    $:id=>elements[id], state, uid:()=> 'answer-1', save:()=>writable,
    Option:class {},
    navigator:{clipboard:{writeText:async text=>{copied=text;}}}
  });
  for (const file of ['writing-languages.js','cv-answers.js','cv-source-review.js','cv-evidence-ranking.js','ai-prompt.js']) {
    runInContext(readFileSync(new URL('../client/'+file,import.meta.url),'utf8'),context);
  }

  elements['ai-question-import'].value='{"questions":["What was the reporting tool result?"]}';
  elements['import-ai-questions'].onclick();
  assert.equal(rows.length,1);
  assert.equal(rows[0].querySelector('[data-question]').readOnly,true);
  await elements['copy-ai-prompt'].onclick();
  assert.equal(copied,undefined);
  elements['ai-question-import'].value='{"questions":["What was the reporting tool result?"]}';
  elements['import-ai-questions'].onclick();
  assert.equal(rows.length,1);
  const question = rows[0].querySelector('[data-question]');
  const answer = rows[0].querySelector('[data-answer]');
  const omit = rows[0].querySelector('[data-omit]');
  question.value='What was the reporting tool result?';
  answer.value='Cut reporting time by 30%.';
  omit.checked=true;
  rows[0].querySelector('[data-save-answer]').onclick();
  assert.equal(state.cvAnswers,undefined);
  omit.checked=false;
  rows[0].querySelector('[data-save-answer]').onclick();
  assert.equal(state.cvAnswers.length,1);

  runInContext('clearCvQuestions()',context);
  await elements['copy-ai-prompt'].onclick();
  assert.doesNotMatch(copied,/30%/);
  elements['cv-answer-choice'].value='answer-1';
  elements['use-cv-answer'].onclick();
  await elements['copy-ai-prompt'].onclick();
  assert.match(copied,/"verifiedAnswer": "Cut reporting time by 30%."/);
  rows[0].querySelector('[data-answer]').value='A draft-only edit';
  assert.equal(state.cvAnswers[0].answer,'Cut reporting time by 30%.');

  writable=false;
  elements['delete-cv-answer'].onclick();
  assert.equal(state.cvAnswers.length,1);
  writable=true;
  elements['delete-cv-answer'].onclick();
  assert.equal(state.cvAnswers.length,0);
});


test('source review rejects bad line IDs, keeps employer headings and blocks a stale review', () => {
  const elements = new Proxy({}, {get(target,id){return target[id] ??= mockLanguageField();}});
  const form=elements['draft-form'];
  form.elements={description:{value:'Coordinate releases\nOptional: French'}};
  elements['ai-experience'].value='Example Studio\nRan a release\nSample Lab\nReduced delays by 20%';
  const context=createContext({
    $:id=>elements[id], Option:class {constructor(text,value){this.value=value;}},
    node:mockLanguageField
  });
  runInContext(sourceReviewScript,context);
  runInContext(rankingScript,context);
  elements['start-cv-source-review'].onclick();
  assert.equal(context.reviewedCvSources(),false);
  elements['cv-source-response'].value='{"required":[1],"optional":[99],"heading":[1,3],"fact":[2,4]}';
  elements['load-cv-source-suggestions'].onclick();
  assert.match(elements['cv-source-status'].textContent,/Could not load/);
  elements['cv-source-response'].value='{"required":[1],"optional":[2],"heading":[1,3],"fact":[2,4]}';
  elements['load-cv-source-suggestions'].onclick();
  elements['confirm-cv-sources'].onclick();
  assert.deepEqual(JSON.parse(JSON.stringify(context.reviewedCvSources())),{
    required:['Coordinate releases'],optional:['Optional: French'],evidence:[
      {project:'Example Studio',fact:'Ran a release'},
      {project:'Sample Lab',fact:'Reduced delays by 20%'}
    ]
  });
  form.elements.description.value='New vacancy';
  assert.equal(context.reviewedCvSources(),false);
});

test('local Qwen offers suggestions without confirming them and the hosted demo does not call it', async () => {
  const elements = new Proxy({}, {get(target,id){return target[id] ??= mockLanguageField();}});
  elements['draft-form'].elements={description:{value:'Coordinate releases'}};
  elements['ai-experience'].value='Example Studio\nCoordinated releases';
  const calls=[];
  const request=async (url,options)=>{
    calls.push({url,options});
    return {ok:true,json:async()=>options.method==='POST'?
      {required:[1],optional:[],heading:[1],fact:[2]}:{available:true}};
  };
  const globals={$:id=>elements[id],node:mockLanguageField,fetch:request,Option:class {}};
  runInContext(sourceReviewScript,createContext({...globals,location:{hostname:'demo.example.test'}}));
  assert.equal(calls.length,0);

  const local=createContext({...globals,location:{hostname:'localhost'}});
  runInContext(sourceReviewScript,local);
  runInContext(rankingScript,local);
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(elements['suggest-local-cv-sources'].hidden,false);
  elements['start-cv-source-review'].onclick();
  await elements['suggest-local-cv-sources'].onclick();
  assert.equal(calls[1].options.method,'POST');
  assert.match(elements['cv-source-response'].value,/"heading":\[1\]/);
  assert.equal(local.reviewedCvSources(),false);
});

test('local clarification needs confirmed sources and unresolved questions block the prompt', async () => {
  const elements=new Proxy({}, {get(target,id){return target[id] ??= mockLanguageField();}});
  elements['draft-form'].elements={
    role:{value:'Delivery Manager'},description:{value:'Experience with Datadog'},lang:{value:'en'}
  };
  elements['ai-experience'].value='Example Studio\nMaintained Grafana alerts.';
  const rows=[];
  elements['ai-questions']={children:rows,append:row=>rows.push(row),replaceChildren:()=>{rows.length=0;}};
  elements['ai-question-template']={content:{firstElementChild:{cloneNode(){
    const fields=Object.fromEntries(['question','answer','omit','save-answer','remove']
      .map(key=>['[data-'+key+']',{value:'',checked:false,focus(){}}]));
    return {querySelector:key=>fields[key]};
  }}}};
  let request, copied;
  const context=createContext({
    $:id=>elements[id],node:mockLanguageField,Option:class {},
    fetch:async (url,options)=>{
      request={url,body:JSON.parse(options.body)};
      return {ok:true,json:async()=>({questions:['Have you used Datadog?'],requirements:['Experience with Datadog']})};
    },
    navigator:{clipboard:{writeText:async text=>{copied=text;}}}
  });
  for(const name of ['writing-languages.js','cv-source-review.js','cv-evidence-ranking.js','ai-prompt.js']){
    runInContext(readFileSync(new URL('../client/'+name,import.meta.url),'utf8'),context);
  }
  await elements['ask-local-cv-questions'].onclick();
  assert.equal(request,undefined);
  elements['start-cv-source-review'].onclick();
  elements['cv-source-response'].value='{"required":[1],"optional":[],"heading":[1],"fact":[2]}';
  elements['load-cv-source-suggestions'].onclick();
  elements['confirm-cv-sources'].onclick();
  await elements['ask-local-cv-questions'].onclick();
  assert.equal(request.url,'/api/local-ai/clarify');
  assert.equal(request.body.sources.required[0],'Experience with Datadog');
  assert.equal(rows[0].querySelector('[data-question]').value,'Have you used Datadog?');
  await elements['copy-ai-prompt'].onclick();
  assert.equal(copied,undefined);
  rows[0].querySelector('[data-omit]').checked=true;
  await elements['copy-ai-prompt'].onclick();
  assert.match(copied,/"omit": true/);
  assert.match(copied,/"requirement": "Experience with Datadog"/);
});

test('evidence ranking returns original wording and cannot add or duplicate a fact', () => {
  const elements=new Proxy({}, {get(target,id){return target[id] ??= mockLanguageField();}});
  const context=createContext({$:id=>elements[id]});
  runInContext(rankingScript,context);
  const evidence=[
    {project:'Northline',fact:'Coordinated a release.'},
    {project:'Sample Studio',fact:'Redujo un 18% la mediana del tiempo de espera.'}
  ];
  assert.equal(context.formatRankedCvEvidence(evidence,[1,0]),
    'Sample Studio\nRedujo un 18% la mediana del tiempo de espera.\n\nNorthline\nCoordinated a release.');
  for(const order of [[0],[1,1],[0,2],[0,'1']]){
    assert.throws(()=>context.formatRankedCvEvidence(evidence,order),/incomplete evidence order/);
  }
});

test('evidence insertion preserves the original fact and existing draft text', () => {
  const elements=new Proxy({}, {get(target,id){return target[id] ??= mockLanguageField();}});
  const context=createContext({$:id=>elements[id]});
  runInContext(rankingScript,context);
  const original='Hello,\n\nBest wishes';
  const fact='Reduced median waiting time by 18%.';
  const inserted=context.insertEvidenceParagraph(original,8,fact);
  assert.equal(inserted.text,'Hello,\n\n'+fact+'\n\nBest wishes');
  assert.equal(inserted.text.slice(inserted.cursor),'Best wishes');
});
