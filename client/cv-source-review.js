'use strict';

let cvSourceReview=null;
const sourceReviewGroups={
 vacancy:{title:'Vacancy requirements',choices:{'':'Ignore',required:'Required',optional:'Optional'}},
 evidence:{title:'CV evidence',choices:{'':'Ignore',heading:'Project or employer heading',fact:'Verified fact'}}
};

// Split source text into exact, numbered lines for suggestion and review.
function sourceReviewSnapshot(){
 return {
  vacancy:$('draft-form').elements.description.value.trim().slice(0,5000),
  evidence:$('ai-experience').value.trim().slice(0,4000)
 };
}

function numberedCvLines(text){
 return new Map(text.split(/\r?\n/).flatMap((line,index)=>line.trim()?[[index+1,line.trim()]]:[]));
}

// Build editable classifications without using AI output as HTML or source text.
function renderCvSourceReview(snapshot){
 const review={snapshot,rows:{},confirmed:null};
 const groups=[];
 for(const [key,{title,choices}] of Object.entries(sourceReviewGroups)){
  const group=node('fieldset');
  group.append(node('legend',title));
  review.rows[key]=new Map();
  for(const [id,text] of numberedCvLines(snapshot[key])){
   const field=node('label');
   field.append(node('span',text));
   const select=node('select');
   for(const [value,name] of Object.entries(choices))select.add(new Option(name,value));
   select.onchange=()=>{
    review.confirmed=null;
    $('cv-source-summary').replaceChildren();
    clearLocalCvRanking();
    $('cv-source-status').textContent='Review updated. Confirm the selected sources before drafting.';
   };
   field.append(select);
   group.append(field);
   review.rows[key].set(id,{text,select});
  }
  groups.push(group);
 }
 $('cv-source-lines').replaceChildren(...groups);
 cvSourceReview=review;
 $('cv-source-controls').hidden=false;
}

// Reject unknown, repeated or overlapping IDs so a stale AI reply cannot silently misclassify rows.
function parseCvSourceSuggestions(text,rows){
 const raw=text.trim();
 const fenced=raw.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
 const data=JSON.parse(fenced?.[1]??raw);
 const choices={vacancy:['required','optional'],evidence:['heading','fact']};
 if(!data||typeof data!=='object'||Object.keys(data).length!==4)throw Error('Invalid suggestions');
 for(const [key,kinds] of Object.entries(choices)){
  const used=new Set();
  for(const kind of kinds){
   if(!Array.isArray(data[kind]))throw Error('Missing category');
   for(const id of data[kind]){
    if(!rows[key].has(id)||used.has(id))throw Error('Invalid line number');
    used.add(id);
   }
  }
 }
 return data;
}

// Keep each selected fact under its nearest reviewed source heading.
function selectedCvSources(rows){
 const requirements={required:[],optional:[]};
 for(const {text,select} of rows.vacancy.values()){
  if(select.value)requirements[select.value].push(text);
 }
 const evidence=[];
 let project;
 for(const {text,select} of rows.evidence.values()){
  if(select.value==='heading')project=text;
  if(select.value==='fact'){
   if(!project)throw Error('Choose a project or employer heading above each selected fact.');
   evidence.push({project,fact:text});
  }
 }
 if(!requirements.required.length&&!requirements.optional.length)throw Error('Select at least one vacancy requirement.');
 if(!evidence.length)throw Error('Select at least one verified CV fact.');
 return {...requirements,evidence};
}

function sameCvSources(snapshot){
 const current=sourceReviewSnapshot();
 return snapshot.vacancy===current.vacancy&&snapshot.evidence===current.evidence;
}

// Null keeps the optional flow available. False blocks drafting with an unfinished or stale review.
function reviewedCvSources(){
 if(!cvSourceReview)return null;
 return sameCvSources(cvSourceReview.snapshot)&&cvSourceReview.confirmed||false;
}

function clearCvSourceReview(){
 cvSourceReview=null;
 clearLocalCvRanking();
 $('cv-source-controls').hidden=true;
 $('cv-source-lines').replaceChildren();
 $('cv-source-summary').replaceChildren();
 $('cv-source-response').value='';
 $('cv-source-instructions').hidden=true;
 $('cv-source-prompt').value='';
 $('cv-source-status').textContent='';
}

$('start-cv-source-review').onclick=()=>{
 const snapshot=sourceReviewSnapshot();
 if(!snapshot.vacancy||!snapshot.evidence){
  $('cv-source-status').textContent='Add a job description and verified CV text first.';
  return;
 }
 clearCvSourceReview();
 renderCvSourceReview(snapshot);
 $('cv-source-status').textContent='Review the lines yourself or ask your AI to suggest selections.';
};

$('copy-cv-source-review').onclick=async()=>{
 if(!sameCvSources(cvSourceReview.snapshot)){
  $('cv-source-status').textContent='Source text changed. Start the review again.';
  return;
 }
 const source=cvSourceReview.snapshot;
 const prompt=[
  'Classify these numbered source lines. Return only JSON with four arrays of line numbers: required, optional, heading, fact.',
  'Use required and optional for vacancy criteria. For the CV use heading for employer or project titles and fact for direct evidence. Leave irrelevant lines out. Do not write, paraphrase or combine claims.',
  JSON.stringify({vacancy:Object.fromEntries(numberedCvLines(source.vacancy)),
   evidence:Object.fromEntries(numberedCvLines(source.evidence))},null,2)
 ].join('\n\n');
 try{
  await navigator.clipboard.writeText(prompt);
  $('cv-source-status').textContent='Prompt copied. Paste it into your AI tool and bring the response back here.';
 }catch{
  $('cv-source-prompt').value=prompt;
  $('cv-source-instructions').hidden=false;
  $('cv-source-prompt').select();
 }
};

$('load-cv-source-suggestions').onclick=()=>{
 if(!sameCvSources(cvSourceReview.snapshot)){
  $('cv-source-status').textContent='Source text changed. Start the review again.';
  return;
 }
 try{
  const {rows}=cvSourceReview;
  const suggestions=parseCvSourceSuggestions($('cv-source-response').value,rows);
  for(const group of Object.values(rows))for(const {select} of group.values())select.value='';
  for(const [kind,ids] of Object.entries(suggestions)){
   const group=kind==='required'||kind==='optional'?rows.vacancy:rows.evidence;
   for(const id of ids)group.get(id).select.value=kind;
  }
  cvSourceReview.confirmed=null;
  clearLocalCvRanking();
  $('cv-source-summary').replaceChildren();
  $('cv-source-status').textContent='Suggestions loaded. Check each selection against the source before confirming.';
 }catch{
  $('cv-source-status').textContent='Could not load suggestions. Paste the complete response for these source lines.';
 }
};

$('confirm-cv-sources').onclick=()=>{
 if(!sameCvSources(cvSourceReview.snapshot)){
  $('cv-source-status').textContent='Source text changed. Start the review again.';
  return;
 }
 try{
  cvSourceReview.confirmed=selectedCvSources(cvSourceReview.rows);
  const summary=node('ul');
  for(const {project,fact} of cvSourceReview.confirmed.evidence){
   summary.append(node('li',project+' · '+fact));
  }
  $('cv-source-summary').replaceChildren(summary);
  $('cv-source-status').textContent='Sources confirmed for this application.';
 }catch(error){$('cv-source-status').textContent=error.message;}
};

$('cancel-cv-sources').onclick=()=>{
 clearCvSourceReview();
 $('start-cv-source-review').focus();
};


// Detect the packaged launcher only on this computer. The hosted demo skips this request.
if(typeof fetch==='function'&&['localhost','127.0.0.1'].includes(globalThis.location?.hostname)){
 const route='/api/local-ai/source-review';
 const suggest=$('suggest-local-cv-sources');
 fetch(route,{cache:'no-store'}).then(response=>response.ok?response.json():null).then(info=>{
  suggest.hidden=info?.available!==true;
  $('ask-local-cv-questions').hidden=info?.clarification!==true;
  $('rank-local-cv-evidence').hidden=info?.evidenceRanking!==true;
 }).catch(()=>{});
 suggest.onclick=async()=>{
  const review=cvSourceReview;
  if(!review||!sameCvSources(review.snapshot)){
   $('cv-source-status').textContent='Source text changed. Start the review again.';
   return;
  }
  suggest.disabled=true;
  $('cv-source-status').textContent='Qwen is checking the source lines on this computer…';
  try{
   const body=Object.fromEntries(Object.entries(review.snapshot).map(([key,text])=>
    [key,Object.fromEntries(numberedCvLines(text))]));
   const response=await fetch(route,{
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)
   });
   const result=await response.json();
   if(cvSourceReview!==review||!sameCvSources(review.snapshot))return;
   if(!response.ok)throw Error(result.error||'Local suggestions were unavailable.');
   const suggestions=JSON.stringify(result);
   parseCvSourceSuggestions(suggestions,review.rows);
   $('cv-source-response').value=suggestions;
   $('cv-source-status').textContent='Qwen suggestions are ready. Choose Load suggestions and check the selections.';
  }catch(error){
   if(cvSourceReview===review&&sameCvSources(review.snapshot))$('cv-source-status').textContent=error.message;
  }finally{suggest.disabled=false;}
 };
}
