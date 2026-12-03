'use strict';
state.packs ||= [];
enrichDirectory();
let pack=null;
const form=$('draft-form');
function listPacks(){
 const list=$('pack-list');list.replaceChildren(new Option('New application',''));
 for(const item of state.packs)list.add(new Option([item.data.contact,item.data.company,item.data.role,packRouteApproved(item)?'Approved':'Draft'].filter(Boolean).join(' · '),item.id));
 list.value=pack?.id||'';
}
function snapshot(item){return JSON.stringify([item.to||item.portal||'',item.subject,item.data,item.text.email,item.text.letter,item.text.cv]);}
function updateApproval(){
 const portalOnly=Boolean(packFormRoute(pack));
 const required=packDocumentKinds(pack);
 const complete=packRouteApproved(pack);
 const count=required.filter(kind=>isApproved(pack,kind)).length;
 $('review-state').textContent=count+' of '+required.length+' approved';
 for(const tab of document.querySelectorAll('#draft-tabs [data-draft]')){
  const approved=isApproved(pack,tab.dataset.draft);
  tab.dataset.approved=String(approved);
  tab.querySelector('.document-status').textContent=approved?'Approved':'To review';
 }
 const names={email:'email',letter:'cover letter',cv:'CV'};
 $('approve-part').textContent=isApproved(pack,activeDraft)?'Approved · '+names[activeDraft]:'Approve '+names[activeDraft];
 $('approve-part').disabled=Boolean(pack.sentId)||isApproved(pack,activeDraft);
 $('form-submission').hidden=!portalOnly;
 $('mail-fields').hidden=portalOnly;
 $('review-email-tab').hidden=portalOnly;
 $('pack-to').required=!portalOnly;
 $('open-email').hidden=portalOnly;
 $('open-email').disabled=!complete||!pack.to?.trim();
 for(const id of ['download-form-cv','download-form-letter','recruiter-autofill'])$(id).disabled=!complete;

}
function persistPack(){
 if(pack.approved!==snapshot(pack))pack.approved=null;
 save();listPacks();updateApproval();
}
const spanishMarkets=new Set(['Spain','Chile']);
function defaultOutreachLanguage(record){
 return spanishMarkets.has(record.market)?'es':'en';
}
function syncLanguage(){
 const {market,lang}=form.elements;
 const allowed=spanishMarkets.has(market.value);
 const spanish=lang.querySelector('option[value=es]');
 spanish.disabled=!allowed;
 if(!allowed)lang.value='en';
}
function openPack(item){
 hydrate(item);
 pack=item;for(const [key,value] of Object.entries(item.data))if(form.elements[key])form.elements[key].value=value;
 syncLanguage();
 $('draft-text').readOnly=Boolean(item.sentId);
 for(const id of ['pack-to','pack-subject','save-pack'])$(id).disabled=Boolean(item.sentId);
 drafts=item.text;$('pack-to').value=item.to;$('pack-subject').value=item.subject;$('draft-output').hidden=false;
 $('route-detail').replaceChildren();
 if(formURL(item.portal)&&!packFormRoute(item)){
  $('route-detail').append(link('Open candidate submission page',item.portal));
 }
 if(item.source)$('route-detail').append(document.createTextNode(' '),link('Published contact details',item.source));
 selectDraft(packFormRoute(item)?'cv':'email');listPacks();updateApproval();show('studio');
}
function resetPack(){pack=null;drafts=null;form.reset();syncLanguage();$('draft-output').hidden=true;listPacks();}
$('pack-list').onchange=e=>{const found=state.packs.find(item=>item.id===e.target.value);if(found)openPack(found);else resetPack();};
function createPack(data,to='',record=''){
 if(!requireCandidateProfile())return;
 const item={id:uid(),record,data,to,subject:buildOutreach(data).subject,text:generate(data),approved:null,copyVersion:6,profileRevision:customPreview?(state.candidateRevision || 0):undefined};
 state.packs.push(item);openPack(item);persistPack();
}
function startDraft(r,isRecruiter){
 if(!requireCandidateProfile())return;
 const record=(isRecruiter?'recruiter:':'job:')+r.id;
 const found=state.packs.find(item=>item.record===record);
 if(found){openPack(found);return;}
 createPack({role:r.role||getSearchProfile().role||'Technical Project Manager',company:r.company,contact:r.contact||'',market:r.market,lang:defaultOutreachLanguage(r),audience:isRecruiter?'recruiter':'company',variant:customPreview?'':state.variants[0].id,description:isRecruiter?[r.focus,r.notes].filter(Boolean).join('\n'):r.description,opening:''},r.email||'',record);
}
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
 $('review-state').textContent=kept?(hostedDemo?'Draft saved temporarily in this browser.':'Draft saved locally.'):'Draft kept on this page only.';
};
$('approve-part').onclick=()=>{
 if(!currentCandidateDraft(pack)||!packDocumentKinds(pack).includes(activeDraft)||!pack.text[activeDraft].trim())return;
 if(!packFormRoute(pack)&&(!$('pack-to').reportValidity()||!$('pack-subject').reportValidity()))return;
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
  try{cvPdf(pack.text.cv);}catch(e){notify(e.message);return;}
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
 try{download(exportStem()+'-CV.pdf','application/pdf',cvPdf(pack.text.cv));}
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
$('open-email').onclick=()=>{
 if(!pack?.to?.trim()||!currentCandidateDraft(pack)||!docKinds.every(kind=>isApproved(pack,kind)))return;
 try{download(exportStem()+'-Application.eml','message/rfc822',reviewedMessage(pack,true));}
 catch(error){notify(error.message);}
};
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
function refreshCvWording(){for(const item of state.packs)hydrate(item);}
refreshCvWording();
syncLanguage();
save();
listPacks();
const cvDialog=$('cv-preview-dialog');
let previewPdfBytes;
function renderCvPages(pages){
 const scale=2;
 const canvases=pages.map((lines,index)=>{
  const page=node('canvas');
  page.width=595*scale;page.height=842*scale;
  page.setAttribute('role','img');
  page.setAttribute('aria-label','CV page '+(index+1)+' of '+pages.length);
  const ctx=page.getContext('2d');
  ctx.scale(scale,scale);
  ctx.fillStyle='#fff';ctx.fillRect(0,0,595,842);
  ctx.fillStyle='#bf5224';ctx.fillRect(46,36,503,2);
  for(const {line,x,y,size,bold,color} of lines){
   ctx.font=(bold?'bold ':'')+size+'px Helvetica, Arial, sans-serif';
   ctx.fillStyle='rgb('+color.split(' ').map(n=>Math.round(Number(n)*255)).join(',')+')';
   ctx.fillText(line,x,842-y);
  }
  ctx.fillStyle='#d1d1d1';ctx.fillRect(46,800,503,1);
  ctx.font='9px Helvetica, Arial, sans-serif';ctx.fillStyle='#4d5761';
  ctx.fillText((index+1)+' / '+pages.length,512,815);
  return page;
 });
 $('cv-preview-pages').replaceChildren(...canvases);
}
function openCvPreview(){
 if(!pack||!currentCandidateDraft(pack))return;
 try{
  let pages;
  previewPdfBytes=cvPdf(pack.text.cv,layout=>{pages=layout;});
  $('cv-preview-count').textContent=pages.length+' of '+cvPageLimit+' pages';
  try{renderCvPages(pages);}
  catch{$('cv-preview-pages').replaceChildren(node('p','This browser could not display the preview. Download the PDF to open it.'));}
  cvDialog.showModal();
 }catch(e){notify(e.message);}
}
$('preview-cv').onclick=openCvPreview;
$('download-cv-word').onclick=()=>{
 if(!pack||!currentCandidateDraft(pack))return;
 download(exportStem()+'-CV.docx','application/vnd.openxmlformats-officedocument.wordprocessingml.document',wordDocument(pack.text.cv));
};
$('download-cv-current').onclick=()=>{
 if(!pack||!currentCandidateDraft(pack))return;
 try{download(exportStem()+'-CV.pdf','application/pdf',cvPdf(pack.text.cv));}
 catch(e){notify(e.message);}
};
$('download-cv-pdf').onclick=()=>{
 if(previewPdfBytes&&currentCandidateDraft(pack))download(exportStem()+'-CV.pdf','application/pdf',previewPdfBytes);
};
cvDialog.addEventListener('close',()=>{previewPdfBytes=null;$('cv-preview-pages').replaceChildren();});
