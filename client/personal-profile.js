'use strict';

const personalProfileForm = $('personal-profile');
const draftProfileFields = ['name', 'email', 'background', 'phone', 'city', 'linkedin'];
const profileFields = [...draftProfileFields, 'skills', 'languages', 'certifications'];

function candidateProfile(){
 return state.candidateProfile ?? {
  name:previewSetup?.profile.name || '',
  background:previewSetup?.profile.background || ''
 };
}

function requireCandidateProfile(){
 if(!customPreview)return true;
 const {name,email,background}=candidateProfile();
 if((!hostedDemo || previewSetup?.expiresAt > Date.now()) && name && email && background)return true;
 show('profile');
 const firstMissing = Object.entries({name,email,background}).find(([,value])=>!value);
 if(firstMissing)personalProfileForm.elements[firstMissing[0]].focus();
 notify('Add your name, email and a short experience summary before preparing an application.');
 return false;
}

function currentCandidateDraft(item){
 if(!customPreview)return true;
 if(!requireCandidateProfile())return false;
 if(item?.profileRevision===(state.candidateRevision || 0))return true;
 notify('Generate fresh drafts from your updated candidate profile before continuing.');
 return false;
}

function exportStem(){return customPreview?(candidateProfile().name.replace(/[^\p{L}\p{N}]+/gu,'-').replace(/^-|-$/g,'')||'Lodestar'):'Jamie-Morgan';}

function renderCandidateProfile(){
 const profile=candidateProfile();
 // Startup renders before the import script loads. Later full renders reset unsaved suggestions.
 if(typeof clearProfileImport==='function')clearProfileImport();
 for(const field of profileFields)personalProfileForm.elements[field].value=profile[field] || '';
 renderProfileHistory(profile.history);
 $('candidate-name').textContent=profile.name || 'Your workspace';
}

if(customPreview){
 personalProfileForm.hidden=!previewSetup;
 if(previewSetup.profile.locale==='es'){
  $('profile-application-heading').textContent='Aptitudes, idiomas y certificaciones';
  $('profile-skills-label').textContent='Aptitudes';
  $('profile-languages-label').textContent='Idiomas y nivel';
  $('profile-certifications-label').textContent='Certificaciones y entidades emisoras';
 }
 renderCandidateProfile();
 for (const kind of Object.keys(profileHistoryFields)) {
  $('add-profile-' + kind).onclick = () => addProfileHistoryEntry(kind)?.querySelector('input').focus();
 }
 personalProfileForm.onsubmit=event=>{
  event.preventDefault();
  const values=new FormData(personalProfileForm);
  const next=Object.fromEntries(profileFields.map(field=>[field,String(values.get(field)).trim()]));
  const history=readProfileHistory();
  if(!validProfileHistory(history)){notify('Check the work and education dates before saving.');return;}
  if(history)next.history=history;
  if(!saveReviewedProfileImport())return;
  // Only edits to fields used by the draft templates require new document approvals.
  const previous=candidateProfile();
  if(draftProfileFields.some(field=>next[field]!== (previous[field] || ''))){
   state.candidateRevision=(state.candidateRevision || 0)+1;
   for(const item of state.packs){item.reviews={};item.approved=null;}
  }
  state.candidateProfile=next;
  $('candidate-name').textContent=next.name;
  notify(save()?'Candidate profile saved.':'Candidate profile kept on this page only.');
 };
}
