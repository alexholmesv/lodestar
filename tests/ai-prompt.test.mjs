import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createContext, runInContext } from 'node:vm';

test('copies only the named role, requirements, and verified experience', async () => {
  const elements = {
    'draft-form': {elements:{
      role:{value:'Product Manager'},description:{value:'Prioritise SaaS features'},
      lang:{value:'en'},contact:{value:'do-not-copy@example.test'}
    }},
    'ai-questions':{children:[]},'add-ai-question':{},
    'ai-document-language':{},'ai-recruiter-language':{},'ai-regions':{},
    'ai-experience':{value:'Cut ticket volume by 20%'},
    'ai-prompt-status':{},'ai-prompt-text':{select(){}},'ai-prompt-fallback':{},'copy-ai-prompt':{}
  };
  let copied;
  const context = createContext({
    $:id=>elements[id], navigator:{clipboard:{writeText:async text=>{copied=text;}}}
  });
  const script = new URL('../client/ai-prompt.js', import.meta.url);
  runInContext(readFileSync(script,'utf8'),context);
  elements['ai-document-language'].value='Japanese';
  elements['ai-recruiter-language'].value='Spanish';
  elements['ai-regions'].value='Japan, Spain';
  await elements['copy-ai-prompt'].onclick();
  assert.match(copied,/ask up to three focused questions and stop/);
  assert.match(copied,/Never add unsupported skills/);
  assert.match(copied,/Cut ticket volume by 20%/);
  assert.match(copied,/"documentLanguage": "Japanese"/);
  assert.match(copied,/"outreachLanguage": "Spanish"/);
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

  elements['ai-experience'].value='';
  await elements['copy-ai-prompt'].onclick();
  assert.equal(elements['ai-prompt-text'].value,'');
  assert.match(elements['ai-prompt-status'].textContent,/first/);
});
