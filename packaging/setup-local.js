'use strict';

const setupStrings={
 en:{
  title:'Set up Lodestar on your computer', language:'Language', progress:'Model download',
  python:'Python runs the Lodestar launcher. Install Python 3, then double-click Open Lodestar again.',
  pythonLink:'Get Python 3', runtimeLink:'Download Ollama', check:'Check again', download:'Download AI model',
  start:'Continue to Lodestar', skip:'Continue without local AI',
  about:'Local AI is optional. The AI model runs on this computer.',
  checking:'Checking what is already installed…',
  runtime:'Open the downloaded installer, follow its prompts and open Ollama. This page will detect it automatically.',
  model:'Ollama is ready. Download the AI model to enable local AI. The download is about 2.5 GB.',
  downloading:'Downloading the AI model. Keep the Lodestar launcher running.',
  ready:'Local AI is ready to use.',
  failed:'The download did not finish. Check your connection and free disk space, then try again.',
  retry:'Retry download', unavailable:'Open the Lodestar launcher again to resume setup.'
 },
 es:{
  title:'Configura Lodestar en tu ordenador', language:'Idioma', progress:'Descarga del modelo',
  python:'Python ejecuta el iniciador de Lodestar. Instala Python 3 y vuelve a abrir Open Lodestar.',
  pythonLink:'Descargar Python 3', runtimeLink:'Descargar Ollama', check:'Volver a comprobar', download:'Descargar modelo de IA',
  start:'Continuar a Lodestar', skip:'Continuar sin IA local',
  about:'La IA local es opcional. El modelo de IA se ejecuta en este ordenador.',
  checking:'Comprobando qué está instalado…',
  runtime:'Abre el instalador descargado, sigue sus pasos y abre Ollama. Esta página lo detectará automáticamente.',
  model:'Ollama está listo. Descarga el modelo para activar la IA local. La descarga ocupa unos 2,5 GB.',
  downloading:'Descargando el modelo de IA. Mantén abierto el iniciador de Lodestar.',
  ready:'La IA local está lista.',
  failed:'La descarga quedó incompleta. Comprueba la conexión y el espacio disponible, e inténtalo de nuevo.',
  retry:'Reintentar descarga', unavailable:'Abre de nuevo el iniciador de Lodestar para continuar.'
 }
};
const setupElement=id=>document.getElementById('setup-'+id);
const setupLocale=setupElement('language');
const setupRoute='/api/local-ai/setup';
const setupLocal=['localhost','127.0.0.1'].includes(location.hostname);
const setupSkipKey='lodestar-local-ai-later';
const ollamaInstaller=navigator.platform.startsWith('Win')?
 'https://ollama.com/download/OllamaSetup.exe':'https://ollama.com/download/Ollama.dmg';
let setupState={phase:setupLocal?'checking':'python'};
let setupTimer;
let checkingSetup=false;

setupLocale.value=navigator.language?.startsWith('es')?'es':'en';
setupLocale.onchange=renderLocalSetup;

// Display one next step while preserving the option to skip local AI.
function renderLocalSetup(){
 const copy=setupStrings[setupLocale.value];
 document.documentElement.lang=setupLocale.value;
 setupElement('language-label').textContent=copy.language;
 setupElement('title').textContent=copy.title;
 const {phase,percent}=setupState;
 setupElement('description').textContent=phase==='python'?copy.python:copy.about;
 setupElement('status').textContent=phase==='python'?'':copy[phase];
 const link=setupElement('download');
 link.hidden=!['python','runtime'].includes(phase);
 link.href=phase==='python'?'https://www.python.org/downloads/':
  ollamaInstaller;
 link.textContent=phase==='python'?copy.pythonLink:copy.runtimeLink;
 setupElement('check').hidden=!['runtime','unavailable'].includes(phase);
 setupElement('check').textContent=copy.check;
 setupElement('model').hidden=!['model','failed'].includes(phase);
 setupElement('model').textContent=phase==='failed'?copy.retry:copy.download;
 setupElement('continue').hidden=!setupLocal||phase==='checking';
 setupElement('continue').textContent=phase==='ready'?copy.start:copy.skip;
 const progress=setupElement('progress');
 progress.hidden=phase!=='downloading';
 progress.setAttribute('aria-label',copy.progress);
 if(Number.isFinite(percent))progress.value=percent;
 else progress.removeAttribute('value');
}

// Only the model button starts a download. Polling reads status without changing it.
async function refreshLocalSetup(download=false){
 if(checkingSetup)return;
 checkingSetup=true;
 clearTimeout(setupTimer);
 if(download){
  setupState={phase:'downloading'};
  renderLocalSetup();
 }
 try{
  const response=await fetch(setupRoute,download?
   {method:'POST',headers:{'Content-Type':'application/json'},body:'{}'}:{cache:'no-store'});
  if(!response.ok)throw Error('Local launcher unavailable');
  const data=await response.json();
  if(!['runtime','model','downloading','ready','failed'].includes(data.phase))throw Error('Invalid setup status');
  setupState=data;
 }catch{setupState={phase:'unavailable'};}
 finally{checkingSetup=false;}
 renderLocalSetup();
 if(['runtime','downloading'].includes(setupState.phase)){
  setupTimer=setTimeout(refreshLocalSetup,setupState.phase==='runtime'?3500:1500);
 }
}

setupElement('check').onclick=()=>refreshLocalSetup();
setupElement('model').onclick=()=>refreshLocalSetup(true);
setupElement('continue').onclick=()=>{
 if(!setupLocal)return;
 try{
  if(setupState.phase==='ready')localStorage.removeItem(setupSkipKey);
  else localStorage.setItem(setupSkipKey,'yes');
 }catch{}
};

function skippedAtLaunch(){
 try{return new URLSearchParams(location.search).has('launch')&&localStorage.getItem(setupSkipKey)==='yes';}
 catch{return false;}
}

if(setupLocal&&skippedAtLaunch())location.replace('index.html');
else{
 renderLocalSetup();
 if(setupLocal)refreshLocalSetup();
}
