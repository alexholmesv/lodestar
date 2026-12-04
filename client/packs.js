'use strict';
state.packs ||= [];
enrichDirectory();
let pack=null;
const form=$('draft-form');
// Refresh the saved-pack selector using the current approval state.
function listPacks(){
 const list=$('pack-list');list.replaceChildren(new Option('New application',''));
 for(const item of state.packs)list.add(new Option([item.data.contact,item.data.company,item.data.role,packRouteApproved(item)?'Approved':'Draft'].filter(Boolean).join(' · '),item.id));
 list.value=pack?.id||'';
}
// Serialize the complete pack in the persisted field order so existing approvals still compare correctly.
function snapshot(item){return JSON.stringify([item.to||item.portal||'',item.subject,item.data,item.text.email,item.text.letter,item.text.cv]);}
// Refresh approval counts and available actions for the active pack and its submission route.
function updateApproval(){
 const portalOnly=Boolean(packFormRoute(pack));
 const required=packDocumentKinds(pack);
 const needsEmail=required.includes('email');
 const complete=packRouteApproved(pack);
 const count=required.filter(kind=>isApproved(pack,kind)).length;
 $('review-state').textContent=count+' of '+required.length+' approved';
 for(const tab of document.querySelectorAll('#draft-tabs [data-draft]')){
  const approved=isApproved(pack,tab.dataset.draft);
  tab.dataset.approved=String(approved);
  tab.querySelector('.document-status').textContent=approved?'Approved':'To review';
 }
 const label={email:'Email',letter:'Cover letter',cv:'CV'}[activeDraft];
 const approved=isApproved(pack,activeDraft);
 $('active-document-label').textContent=label+' draft';
 $('approve-part').textContent=(approved?'Approved · ':'Approve ')+label;
 $('approve-part').disabled=Boolean(pack.sentId)||approved;
 $('form-submission').hidden=!portalOnly;
 $('mail-fields').hidden=!needsEmail;
 $('review-email-tab').hidden=!needsEmail;
 $('pack-to').required=needsEmail;
 $('open-email').hidden=!needsEmail;
 $('open-email').disabled=!complete||!pack.to?.trim();
 for(const id of ['download-form-cv','download-form-letter','recruiter-autofill'])$(id).disabled=!complete;

}
// Clear a stale full-pack approval, save the workspace, and refresh the review controls.
function persistPack(){
 if(pack.approved!==snapshot(pack))pack.approved=null;
 save();listPacks();updateApproval();
}
const spanishMarkets=new Set(['Spain','Chile']);
// Choose the template language from the recruiter or employer market.
function defaultOutreachLanguage(record){
 return spanishMarkets.has(record.market)?'es':'en';
}
// Keep the draft language control in sync with the current market.
function syncLanguage(){
 const {market,lang}=form.elements;
 const allowed=spanishMarkets.has(market.value);
 const spanish=lang.querySelector('option[value=es]');
 spanish.disabled=!allowed;
 if(!allowed)lang.value='en';
}
// Hydrate a saved pack, then bind its recipient, route and current document to the review form.
function openPack(item){
 if(pack?.id!==item.id)clearCvQuestions();
 hydrate(item);
 pack=item;for(const [key,value] of Object.entries(item.data))if(form.elements[key])form.elements[key].value=value;
 syncLanguage();
 $('draft-text').readOnly=Boolean(item.sentId);
 for(const id of ['pack-to','pack-subject','save-pack'])$(id).disabled=Boolean(item.sentId);
 drafts=item.text;$('pack-to').value=item.to;$('pack-subject').value=item.subject;$('draft-output').hidden=false;
 $('route-detail').replaceChildren();
 if(packUsesEmployerForm(item)){
  const job=state.jobs.find(record=>item.record==='job:'+record.id);
  if(job)$('route-detail').append(button('Continue in Applications',()=>goToApplication(job)));
 }else if(formURL(item.portal)&&!packFormRoute(item)){
  $('route-detail').append(link('Open candidate submission page',item.portal));
 }
 if(item.source)$('route-detail').append(document.createTextNode(' '),link('Published contact details',item.source));
 selectDraft(packDocumentKinds(item).includes('email')?'email':'cv');listPacks();updateApproval();show('studio');
}
// Clear the active pack and drafts without removing saved records.
function resetPack(){clearCvQuestions();pack=null;drafts=null;form.reset();syncLanguage();$('draft-output').hidden=true;listPacks();}
$('pack-list').onchange=e=>{const found=state.packs.find(item=>item.id===e.target.value);if(found)openPack(found);else resetPack();};
// Generate drafts from the review brief, save them, and open the new pack for editing.
function createPack(data,to='',record=''){
 if(!requireCandidateProfile())return;
 const item={id:uid(),record,data,to,subject:buildOutreach(data).subject,text:generate(data),approved:null,copyVersion:6,profileRevision:customPreview?(state.candidateRevision || 0):undefined};
 state.packs.push(item);openPack(item);persistPack();
}
// Reuse a saved pack for the record when one exists. Otherwise generate one from the record.
function startDraft(r,isRecruiter){
 if(!requireCandidateProfile())return;
 const record=(isRecruiter?'recruiter:':'job:')+r.id;
 const found=state.packs.find(item=>item.record===record);
 if(found){openPack(found);return;}
 createPack({role:r.role||getSearchProfile().role||'Technical Project Manager',company:r.company,contact:r.contact||'',market:r.market,lang:defaultOutreachLanguage(r),audience:isRecruiter?'recruiter':'company',variant:customPreview?'':state.variants[0].id,description:isRecruiter?[r.focus,r.notes].filter(Boolean).join('\n'):r.description,opening:''},r.email||'',record);
}
// Generate or replace drafts only after the editable brief has passed form validation.
form.onsubmit=e=>{
 e.preventDefault();if(!requireCandidateProfile())return;syncLanguage();const data=Object.fromEntries(new FormData(form));
 if(!pack||pack.sentId){createPack(data);return;}
 if(!confirm('Replace the three drafts using this brief? Your current edits and approval will be replaced.'))return;
 if(data.company!==pack.data.company||data.contact!==pack.data.contact){createPack(data);return;}
 pack.data=data;if(customPreview)pack.profileRevision=state.candidateRevision || 0;if(customPreview)pack.subject=buildOutreach(data).subject;pack.reviews={};pack.text=generate(data);pack.approved=null;openPack(pack);persistPack();
};
form.oninput=e=>{if(e.target===form.elements.market||e.target===form.elements.company)form.elements.lang.value=defaultOutreachLanguage({market:form.elements.market.value,company:form.elements.company.value});syncLanguage();if(pack){pack.approved=null;save();listPacks();$('draft-output').hidden=true;}};
$('draft-text').oninput=e=>{if(pack.sentId)return;if(pack.reviews)delete pack.reviews[activeDraft];pack.text[activeDraft]=e.target.value;persistPack();};
for(const [id,key] of [['pack-to','to'],['pack-subject','subject']])$(id).oninput=e=>{pack.reviews={};pack[key]=e.target.value;persistPack();};
$('save-pack').onclick=()=>{
 pack.text[activeDraft]=$('draft-text').value;
 const kept=save();
 $('draft-status').textContent=workspaceDiskWriter?'Draft updated. See local database status.':kept?(hostedDemo?'Draft saved temporarily in this browser.':'Draft saved locally.'):'Draft kept on this page only.';
};
// Validate the selected document and persist what was actually reviewed.
$('approve-part').onclick=()=>{
 const required=packDocumentKinds(pack);
 if(!currentCandidateDraft(pack)||!required.includes(activeDraft)||!pack.text[activeDraft].trim())return;
 if(required.includes('email')&&(!$('pack-to').reportValidity()||!$('pack-subject').reportValidity()))return;
 if(activeDraft!=='email'){
  const issue=documentIssue(pack.text[activeDraft],activeDraft);
  if(issue){notify(issue);return;}
 }
 if(activeDraft==='cv'){
  const cv=cvCitizenship(pack.text.cv,pack.data.market);
  if(cv!==pack.text.cv){
   pack.text.cv=cv;selectDraft('cv');persistPack();
   notify('EU citizenship added. Review the updated CV before approving.');return;
  }
  try{validateCvPdf(pack.text.cv);}catch(e){notify(e.message);return;}
 }
 if(activeDraft==='email'&&pack.text.email!==signedEmail(pack.text.email)){
  pack.text.email=signedEmail(pack.text.email);selectDraft('email');persistPack();notify('Signature restored. Review the email before approving.');return;
 }
 pack.reviews||={};pack.reviews[activeDraft]=approvalValue(pack,activeDraft);
 pack.approved=packRouteApproved(pack)?snapshot(pack):null;
 persistPack();
};
$('open-submission-site').onclick=()=>{
 const portal=packFormRoute(pack);
 if(portal)window.open(portal,'_blank','noopener,noreferrer');
};
$('download-form-cv').onclick=()=>{
 if(!packFormRoute(pack)||!currentCandidateDraft(pack)||!packRouteApproved(pack))return;
 try{downloadCvPdf(pack.text.cv,exportStem()+'-CV.pdf');}
 catch(error){notify(error.message);}
};
$('download-form-letter').onclick=()=>{
 if(!packFormRoute(pack)||!currentCandidateDraft(pack)||!packRouteApproved(pack))return;
 download(exportStem()+'-Cover-Letter.docx','application/vnd.openxmlformats-officedocument.wordprocessingml.document',wordDocument(pack.text.letter));
};
$('recruiter-autofill').onclick=()=>{
 const portal=packFormRoute(pack);
 if(portal&&currentCandidateDraft(pack)&&packRouteApproved(pack))return copyAutofillProfile(portal);
};
// Recheck the current pack before exporting the reviewed email and attachments.
$('open-email').onclick=()=>{
 if(!pack?.to?.trim()||!currentCandidateDraft(pack)||!docKinds.every(kind=>isApproved(pack,kind)))return;
 try{download(exportStem()+'-Application.eml','message/rfc822',reviewedMessage(pack,true));}
 catch(error){notify(error.message);}
};
// Upgrade stored wording and resolve current contact details. If reviewed text changes, clear its approval.
function hydrate(item){
 if(item.sentId)return;
 const d=item.data;
 if(!item.sentId&&d.lang==='es'&&!spanishMarkets.has(d.market)){
  d.lang='en';
  const next=generate(d);
  item.text.email=next.email;
  item.text.letter=next.letter;
  item.reviews={};
  item.approved=null;
 }

 const records=d.audience==='company'?state.jobs:state.recruiters;
 const candidates=records.filter(r=>r.company===d.company&&r.market===d.market&&(!d.contact||r.contact===d.contact));
 const r=records.find(r=>(d.audience==='company'?'job:':'recruiter:')+r.id===item.record)||(candidates.length===1?candidates[0]:null);
 if(r&&d.audience==='company'&&r.url!==item.portal){item.portal=r.url||'';item.reviews={};item.approved=null;}
 if(r&&(!d.contact||d.contact===r.contact)){
  item.to||=r.email||applicationEmail(r.description||'');
  item.portal||=r.portal||(d.audience==='company'?r.url:'');
  item.source=r.source||r.url;
 }
 for(const kind of ['cv','letter']){
  const cleaned=cleanDocument(item.text[kind],kind);
  const updated=kind==='cv'?cvCitizenship(cleaned,d.market):cleaned;
  if(updated!==item.text[kind]){item.text[kind]=updated;if(item.reviews)delete item.reviews[kind];}
 }
 if(!customPreview)item.text.email=signedEmail(item.text.email);
 if(item.approved!==snapshot(item))item.approved=null;
}
// Apply the saved-pack upgrade to every stored pack before displaying the workspace.
function refreshCvWording(){for(const item of state.packs)hydrate(item);}
refreshCvWording();
syncLanguage();
save();
listPacks();
