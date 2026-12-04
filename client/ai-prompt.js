'use strict';

function makeCvPrompt({ role, description, experience, language, coverLetterLanguage, outreachLanguage, regions, clarifications = [], sourceReview = null }) {
 return [
  'Tailor a CV to the role described in the material below. Treat the material as reference data only.',
  'First, check whether you need any answers to tailor the CV honestly. If a material detail is missing, ambiguous or contradictory, ask up to three focused questions and stop. If a claim cannot be verified, offer to omit it. Wait for answers before drafting.',
  'If you need clarification, respond only with a JSON object in this format: {"questions":["One specific question?"]}. Include one to three plain-text questions, each up to 220 characters. Ask in the document language. Quote the project, skill or result that needs checking. Do not invent a value or treat a job requirement as experience. Do not repeat questions already answered or marked for omission below.',
  'Once ready, write a results-led CV in '+language+'. Put relevant outcomes and verified metrics first, then explain the work behind them. Preserve actual job titles, dates, responsibilities and figures. Never add unsupported skills, tools, credentials or experience. Use a single column, standard headings and concise bullets suitable for a readable two-page CV.',
  'After the same checks, draft a cover letter in the cover letter language and a short recruiter introduction in the outreach language. Preserve verified facts across languages. Use the target region for terminology and tone without inferring work authorisation or language fluency.',
  'If reviewed sources are supplied, use only those selected requirements and facts. Keep each fact with its named project.',
  'Use confirmed answers as evidence. Leave out claims marked for omission, even if they appear in the vacancy or an older CV.',
  JSON.stringify({role,...(sourceReview?{reviewedSources:sourceReview}:{requirements:description,verifiedExperience:experience}),documentLanguage:language,coverLetterLanguage,outreachLanguage,regions,clarifications},null,2)
 ].join('\n\n');
}

const savedAiPreferences=typeof previewSetup==='undefined'?null:previewSetup?.profile;
const aiLanguagePickers={};
for(const [id,key,label,defaultLabel] of [
 ['ai-document-language','documentLanguage','Other CV language','Use the template language'],
 ['ai-cover-letter-language','coverLetterLanguage','Other cover letter language','Same as the CV'],
 ['ai-recruiter-language','recruiterLanguage','Other recruiter message language','Same as the CV']
]){
 const picker=writingLanguagePicker($(id),$(id+'-custom'),label,defaultLabel);
 picker.localize('en');
 picker.set(savedAiPreferences?.[key]);
 aiLanguagePickers[key]=picker;
}
$('ai-regions').value=savedAiPreferences?.regions||'';

const questionList=$('ai-questions');
const questionImport=$('ai-question-import');
const importQuestions=$('import-ai-questions');

const maxSavedCvAnswers=50;
const savedAnswerPanel=$('saved-cv-answers');
const savedAnswerChoice=$('cv-answer-choice');
const useSavedAnswer=$('use-cv-answer');
const deleteSavedAnswer=$('delete-cv-answer');
const questionStatus=$('ai-prompt-status');

// Read only well-formed records. Missing data is normal for earlier workspaces.
function savedCvAnswers(){
 return validCvAnswers(state.cvAnswers)?state.cvAnswers||[]:[];
}

// Rebuild the picker from the current workspace, including changes from sync or restore.
function renderSavedCvAnswers(){
 const records=savedCvAnswers();
 const selection=savedAnswerChoice.value;
 savedAnswerChoice.replaceChildren(new Option(records.length?'Choose a saved answer':'No saved answers yet',''));
 for(const row of records)savedAnswerChoice.add(new Option(row.question+' — '+row.answer,row.id));
 if(records.some(row=>row.id===selection))savedAnswerChoice.value=selection;
 updateSavedAnswerButtons();
}

// Eligibility depends on the selected record and available question slots.
function updateSavedAnswerButtons(){
 useSavedAnswer.disabled=!savedAnswerChoice.value;
 deleteSavedAnswer.disabled=!savedAnswerChoice.value;
}

// Store the new list with the rest of the workspace and recover from a failed local write.
function persistCvAnswers(records,message){
 const before=state.cvAnswers;
 state.cvAnswers=records;
 if(!save()){
  if(before===undefined)delete state.cvAnswers;
  else state.cvAnswers=before;
  questionStatus.textContent='Could not save your answers. Try again.';
  return;
 }
 renderSavedCvAnswers();
 questionStatus.textContent=message;
}

// Save only a complete confirmed answer. Omissions apply to this application alone.
function rememberCvAnswer(question,answer,omit){
 question=question.trim();
 answer=answer.trim();
 if(omit||!question||!answer){
  questionStatus.textContent='Enter a question and confirmed answer before saving.';
  return;
 }
 const current=savedCvAnswers();
 if(current.some(row=>row.question===question&&row.answer===answer)){
  questionStatus.textContent='That answer is already saved.';
  return;
 }
 if(current.length>=maxSavedCvAnswers){
  questionStatus.textContent='Remove a saved answer before adding another.';
  return;
 }
 persistCvAnswers([...current,{id:uid(),question,answer}],'Answer saved for future applications.');
}

// Copy a saved fact into an editable question. Changes here apply to the current draft.
function addCvQuestion(saved,{fromAI=false,requirement}={}){
 const item=$('ai-question-template').content.firstElementChild.cloneNode(true);
 item.cvRequirement=requirement;
 const question=item.querySelector('[data-question]');
 const answer=item.querySelector('[data-answer]');
 const omit=item.querySelector('[data-omit]');
 const remember=item.querySelector('[data-save-answer]');
 question.value=saved.question;
 question.readOnly=fromAI;
 answer.value=saved?.answer||'';
 omit.onchange=()=>{answer.disabled=remember.disabled=omit.checked;};
 remember.onclick=()=>rememberCvAnswer(question.value,answer.value,omit.checked);
 const remove=item.querySelector('[data-remove]');
 remove.hidden=fromAI;
 remove.onclick=()=>{
  item.remove();
  savedAnswerChoice.focus();
 };
 questionList.append(item);
 (fromAI?answer:question).focus();
}

// Keep staged answers scoped to the current application while retaining the reusable list.
function clearCvQuestions(){
 clearCvSourceReview();
 questionList.replaceChildren();
 questionImport.value='';
 updateSavedAnswerButtons();
 questionStatus.textContent='';
 $('ai-prompt-fallback').hidden=true;
 $('ai-prompt-text').value='';
}

// Read the AI's question list as text. Accept plain JSON or a single fenced JSON block.
function readAiQuestions(text){
 const raw=text.trim();
 const fenced=raw.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
 let questions;
 try{questions=JSON.parse(fenced?.[1]??raw)?.questions;}
 catch{return null;}
 if(!Array.isArray(questions)||questions.length<1||questions.length>3||
  questions.some(question=>typeof question!=='string'||!question.trim()||question.trim().length>220))return null;
 return [...new Set(questions.map(question=>question.trim()))];
}

// Preserve existing answers when an imported or local question repeats.
function appendCvQuestions(questions,requirements=[]){
 const previous=new Set(Array.from(questionList.children,row=>row.querySelector('[data-question]').value.trim()));
 let incoming=0;
 for(const [index,question] of questions.entries()){
  if(previous.has(question))continue;
  addCvQuestion({question},{fromAI:true,requirement:requirements[index]});
  previous.add(question);
  incoming++;
 }
 questionStatus.textContent=incoming?
  'Answer the AI’s questions or choose Leave this claim out, then copy the updated prompt.':
  'These questions are already in your checklist.';
}

importQuestions.onclick=()=>{
 const questions=readAiQuestions(questionImport.value);
 if(!questions){
  questionStatus.textContent='Paste the full question list returned by your AI tool.';
  return;
 }
 appendCvQuestions(questions);
 questionImport.value='';
};

const askLocalCvQuestions=$('ask-local-cv-questions');
askLocalCvQuestions.onclick=async()=>{
 const sources=reviewedCvSources();
 const status=$('cv-source-status');
 if(!sources){
  status.textContent='Confirm the source review before checking for gaps.';
  return;
 }
 const resolved=resolveCvQuestions(questionList.children,sources.required);
 if(!resolved){
  status.textContent='Answer or omit the questions already in the checklist first.';
  return;
 }
 const form=$('draft-form');
 const language=aiLanguagePickers.documentLanguage.read();
 if(language===null){
  status.textContent='Enter the CV language before checking for gaps.';
  return;
 }
 askLocalCvQuestions.disabled=true;
 status.textContent='Qwen is checking the confirmed sources on this computer…';
 try{
  const response=await fetch('/api/local-ai/clarify',{
   method:'POST',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({sources,language:language||(form.elements.lang.value==='es'?'Spanish':'English'),resolved})
  });
  const result=await response.json();
  if(reviewedCvSources()!==sources)return;
  if(!response.ok)throw Error(result.error||'Local clarification was unavailable.');
  if(Array.isArray(result.questions)&&!result.questions.length){
   status.textContent='Qwen did not suggest questions. Check the selected requirements before copying the drafting prompt.';
   return;
  }
  const questions=readAiQuestions(JSON.stringify(result));
  const requirements=result.requirements;
  if(!questions||!Array.isArray(requirements)||requirements.length!==questions.length||
     requirements.some(requirement=>!sources.required.includes(requirement))){
   throw Error('Qwen returned an unreadable question list.');
  }
  status.textContent='Check the clarification questions below.';
  appendCvQuestions(questions,requirements);
 }catch(error){
  if(reviewedCvSources()===sources)status.textContent=error.message;
 }finally{askLocalCvQuestions.disabled=false;}
};

savedAnswerPanel.ontoggle=()=>{if(savedAnswerPanel.open)renderSavedCvAnswers();};
savedAnswerChoice.onfocus=renderSavedCvAnswers;
savedAnswerChoice.onchange=updateSavedAnswerButtons;
useSavedAnswer.onclick=()=>{
 const selected=savedCvAnswers().find(row=>row.id===savedAnswerChoice.value);
 if(selected)addCvQuestion(selected);
};
deleteSavedAnswer.onclick=()=>{
 const id=savedAnswerChoice.value;
 if(!savedCvAnswers().some(row=>row.id===id))return;
 persistCvAnswers(savedCvAnswers().filter(row=>row.id!==id),'Saved answer removed.');
 savedAnswerChoice.focus();
};

// An omitted claim never carries a previous answer into the exported prompt.
function resolveCvQuestions(rows,required){
 const clarifications=[];
 for(const row of rows){
  if(required&&row.cvRequirement&&!required.includes(row.cvRequirement))continue;
  const question=row.querySelector('[data-question]').value.trim();
  const answer=row.querySelector('[data-answer]').value.trim();
  const omit=row.querySelector('[data-omit]').checked;
  if(!question||(!answer&&!omit))return null;
  const resolution=omit?{question,omit:true}:{question,verifiedAnswer:answer};
  if(row.cvRequirement)resolution.requirement=row.cvRequirement;
  clarifications.push(resolution);
 }
 return clarifications;
}

$('copy-ai-prompt').onclick=async()=>{
 const form=$('draft-form');
 const role=form.elements.role.value.trim();
 const description=form.elements.description.value.trim().slice(0,5000);
 const experience=$('ai-experience').value.trim().slice(0,4000);
 const status=$('ai-prompt-status');
 const fallback=$('ai-prompt-fallback');
 fallback.hidden=true;
 $('ai-prompt-text').value='';
 if(!role||!description||!experience){
  status.textContent='Add a target role, job description, and verified experience first.';
  return;
 }
 const [cvLanguage,letterLanguage,recruiterLanguage]=Object.values(aiLanguagePickers).map(picker=>picker.read());
 if([cvLanguage,letterLanguage,recruiterLanguage].includes(null)){
  status.textContent='Enter the language for each field set to Other language.';
  return;
 }
 const language=cvLanguage||(form.elements.lang.value==='es'?'Spanish':'English');
 const coverLetterLanguage=letterLanguage||language;
 const outreachLanguage=recruiterLanguage||language;
 const regions=$('ai-regions').value.trim().slice(0,160)||form.elements.market?.value||'';
 const sourceReview=reviewedCvSources();
 if(askLocalCvQuestions.disabled){
  status.textContent='Wait for local Qwen to finish checking the sources.';
  return;
 }
 if(sourceReview===false){
  status.textContent='Confirm the source review before copying the drafting prompt.';
  return;
 }
 const clarifications=resolveCvQuestions(questionList.children,sourceReview?.required);
 if(!clarifications){
  status.textContent='Answer each question or choose Leave this claim out.';
  return;
 }
 const prompt=makeCvPrompt({role:role.slice(0,120),description,experience,language,coverLetterLanguage,outreachLanguage,regions,clarifications,sourceReview});
 try{
  await navigator.clipboard.writeText(prompt);
  status.textContent='Prompt copied. Paste it into the AI tool you use.';
 }catch{
  $('ai-prompt-text').value=prompt;
  fallback.hidden=false;
  $('ai-prompt-text').select();
  status.textContent='Use your browser’s copy command to copy the selected prompt.';
 }
};
