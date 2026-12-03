import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createContext, runInContext } from 'node:vm';

function mockLanguageField(){
  return {value:'',replaceChildren(){},setAttribute(){},focus(){}};
}
const languageIds=['ai-document-language','ai-cover-letter-language','ai-recruiter-language'];
const languageScript=readFileSync(new URL('../client/writing-languages.js',import.meta.url),'utf8');


test('copies only the named role, requirements, and verified experience', async () => {
  const elements = {
    'draft-form': {elements:{
      role:{value:'Product Manager'},description:{value:'Prioritise SaaS features'},
      lang:{value:'en'},contact:{value:'do-not-copy@example.test'}
    }},
    'ai-questions':{children:[]},'saved-cv-answers':{},'cv-answer-choice':{},'use-cv-answer':{},'delete-cv-answer':{},'ai-question-import':{},'import-ai-questions':{},
    'ai-document-language':{},'ai-cover-letter-language':{},'ai-recruiter-language':{},'ai-regions':{},
    'ai-experience':{value:'Cut ticket volume by 20%'},
    'ai-prompt-status':{},'ai-prompt-text':{select(){}},'ai-prompt-fallback':{},'copy-ai-prompt':{}
  };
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
  for (const file of ['writing-languages.js','cv-answers.js','ai-prompt.js']) {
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
