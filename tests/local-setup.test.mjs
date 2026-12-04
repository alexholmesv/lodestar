import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createContext, runInContext } from 'node:vm';

const script=readFileSync(new URL('../packaging/setup-local.js',import.meta.url),'utf8');

function openWizard(hostname, states=[]){
 const elements=new Map();
 const element=id=>{
  if(!elements.has(id))elements.set(id,{setAttribute(){},removeAttribute(){}});
  return elements.get(id);
 };
 const calls=[];
 const context=createContext({
  document:{getElementById:element,documentElement:{}},
  location:{hostname,search:''},navigator:{language:'en',platform:'Win32'},URLSearchParams,
  fetch:async (url,options)=>{
   calls.push({url,options});
   return {ok:true,json:async()=>states.shift()};
  },
  setTimeout(){},clearTimeout(){}
 });
 runInContext(script,context);
 return {element,calls};
}

test('the offline prerequisite page explains Python without contacting a server',()=>{
 const {element,calls}=openWizard('');
 assert.match(element('setup-description').textContent,/Install Python 3/);
 assert.equal(element('setup-download').href,'https://www.python.org/downloads/');
 assert.equal(calls.length,0);
});

test('guided setup detects Ollama and downloads Qwen only on request',async ()=>{
 const {element,calls}=openWizard('localhost',[
  {phase:'runtime'}, {phase:'model'}, {phase:'downloading',percent:42}, {phase:'ready'}
 ]);
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(element('setup-download').href,'https://ollama.com/download/OllamaSetup.exe');
 assert.equal(element('setup-model').hidden,true);
 await element('setup-check').onclick();
 assert.equal(element('setup-model').hidden,false);
 assert.equal(calls.some(call=>call.options.method==='POST'),false);
 await element('setup-model').onclick();
 assert.equal(calls.at(-1).options.method,'POST');
 assert.equal(element('setup-progress').value,42);
 await element('setup-check').onclick();
 assert.equal(element('setup-continue').textContent,'Continue to Lodestar');
 assert.equal(element('setup-progress').hidden,true);
});
