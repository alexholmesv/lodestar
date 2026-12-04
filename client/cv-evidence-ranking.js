'use strict';

let rankedCvSelection=null;
let rankedCvFacts=[];

// Clear the result whenever its inputs are replaced or selected facts change.
function clearLocalCvRanking(){
 rankedCvSelection=null;
 $('local-cv-evidence-choices').replaceChildren();
 $('run-local-cv-ranking').disabled=true;
 clearRankedCvResult();
}

function clearRankedCvResult(){
 rankedCvFacts=[];
 $('ranked-evidence-insert').hidden=true;
 $('local-cv-ranked-text').value='';
 $('local-cv-ranked-result').hidden=true;
}

// Map model indices back to the exact approved project and fact, rejecting invalid orders.
function formatRankedCvEvidence(evidence,order){
 if(!Array.isArray(order)||order.length!==evidence.length||new Set(order).size!==order.length||
    order.some(index=>!Number.isInteger(index)||index<0||index>=evidence.length)){
  throw Error('Qwen returned an incomplete evidence order. Try again.');
 }
 return order.map(index=>{
  const {project,fact}=evidence[index];
  return project+'\n'+fact;
 }).join('\n\n');
}

$('review-local-cv-evidence').onclick=()=>{
 const sources=reviewedCvSources();
 const status=$('cv-source-status');
 if(!sources){
  status.textContent='Confirm the source review before choosing evidence.';
  return;
 }
 if(!resolveCvQuestions(questionList.children,sources.required)){
  status.textContent='Answer or omit each open question before choosing evidence.';
  return;
 }
 clearLocalCvRanking();
 const options=sources.evidence.map(fact=>{
  const field=node('label',undefined,'check');
  const input=node('input');
  input.type='checkbox';
  input.onchange=clearRankedCvResult;
  field.append(input,node('span',fact.project+' · '+fact.fact));
  return {fact,input,field};
 });
 rankedCvSelection={sources,options};
 $('local-cv-evidence-choices').replaceChildren(...options.map(option=>option.field));
 $('run-local-cv-ranking').disabled=false;
 status.textContent='Select the verified facts you want to prioritise.';
};

$('run-local-cv-ranking').onclick=async()=>{
 const selection=rankedCvSelection;
 const status=$('cv-source-status');
 if(!selection||reviewedCvSources()!==selection.sources){
  clearLocalCvRanking();
  status.textContent='Source selections changed. Confirm them and choose evidence again.';
  return;
 }
 if(!resolveCvQuestions(questionList.children,selection.sources.required)){
  status.textContent='Answer or omit each open question before ranking evidence.';
  return;
 }
 const selected=()=>selection.options.filter(option=>option.input.checked).map(option=>option.fact);
 const evidence=selected();
 if(!evidence.length){
  status.textContent='Select at least one approved fact to rank.';
  return;
 }
 const signature=JSON.stringify(evidence);
 const current=()=>rankedCvSelection===selection&&reviewedCvSources()===selection.sources&&
  JSON.stringify(selected())===signature&&Boolean(resolveCvQuestions(questionList.children,selection.sources.required));
 const run=$('run-local-cv-ranking');
 run.disabled=true;
 clearRankedCvResult();
 status.textContent='Qwen is ranking your approved evidence on this computer…';
 try{
  const response=await fetch('/api/local-ai/rank-evidence',{
   method:'POST',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({...selection.sources,evidence})
  });
  const result=await response.json();
  if(!current())return;
  if(!response.ok)throw Error(result.error||'Local evidence ranking was unavailable.');
  $('local-cv-ranked-text').value=formatRankedCvEvidence(evidence,result.order);
  rankedCvFacts=result.order.map(index=>evidence[index]);
  const picker=$('ranked-evidence-choice');
  picker.replaceChildren(...rankedCvFacts.map(({project,fact},index)=>new Option(project+' · '+fact,String(index))));
  $('ranked-evidence-insert').hidden=false;
  $('local-cv-ranked-result').hidden=false;
  status.textContent='Evidence ranked. Review and copy the original facts in the suggested order.';
 }catch(error){
  if(current())status.textContent=error.message;
 }finally{if(rankedCvSelection===selection)run.disabled=false;}
};

// Insert a complete paragraph without overwriting any draft text or changing a fact.
function insertEvidenceParagraph(text,cursor,paragraph){
 const before=text.slice(0,cursor);
 const after=text.slice(cursor);
 const left=before.trim()?'\n'.repeat(Math.max(0,2-(before.match(/\n*$/)?.[0].length??0))):'';
 const right=after.trim()?'\n'.repeat(Math.max(0,2-(after.match(/^\n*/)?.[0].length??0))):'';
 return {text:before+left+paragraph+right+after,cursor:before.length+left.length+paragraph.length+right.length};
}

$('insert-ranked-evidence').onclick=()=>{
 const sources=reviewedCvSources();
 const fact=rankedCvFacts[Number($('ranked-evidence-choice').value)];
 const editor=$('draft-text');
 if(!sources||!fact||!currentCandidateDraft(pack)||pack.sentId||editor.readOnly)return;
 if(!resolveCvQuestions(questionList.children,sources.required)){
  notify('Answer or omit each open question before inserting evidence.');
  return;
 }
 if(editor.value.includes(fact.fact)){
  notify('This verified fact is already in the current draft.');
  return;
 }
 const paragraph=activeDraft==='cv'?fact.project+'\n'+fact.fact:fact.fact;
 const inserted=insertEvidenceParagraph(editor.value,editor.selectionStart,paragraph);
 editor.value=inserted.text;
 editor.dispatchEvent(new Event('input',{bubbles:true}));
 editor.focus();
 editor.setSelectionRange(inserted.cursor,inserted.cursor);
};

// Hide ranked output as soon as the underlying source text is edited.
for(const input of [$('draft-form')?.elements?.description,$('ai-experience')]){
 input?.addEventListener?.('input',()=>{
  if(rankedCvSelection)clearLocalCvRanking();
 });
}
