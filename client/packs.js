'use strict';
const gmailSession={token:'',expires:0,busy:false,account:''};
state.packs ||= [];
enrichDirectory();
let pack=null;
const form=$('draft-form');
function listPacks(){
 const list=$('pack-list');list.replaceChildren(new Option('New application',''));
 for(const item of state.packs)list.add(new Option([item.data.contact,item.data.company,item.data.role,item.approved?'Approved':'Draft'].filter(Boolean).join(' · '),item.id));
 list.value=pack?.id||'';
}
function snapshot(item){return JSON.stringify([item.to||item.portal||'',item.subject,item.data,item.text.email,item.text.letter,item.text.cv]);}
function updateApproval(){
 const complete=docKinds.every(k=>isApproved(pack,k));
 const count=docKinds.filter(k=>isApproved(pack,k)).length;
 $('review-state').textContent=count+' of 3 approved';
 const names={email:'email',letter:'cover letter',cv:'CV'};
 $('approve-part').textContent=isApproved(pack,activeDraft)?'Approved · '+names[activeDraft]:'Approve '+names[activeDraft];
 $('approve-part').disabled=Boolean(pack.sentId)||isApproved(pack,activeDraft);
 const portalOnly=!pack.to&&pack.portal;
 $('pack-to').required=!portalOnly;
 $('open-email').disabled=!complete;
 $('open-email').textContent=portalOnly?'Download CV and letter':'Download email with attachments';
 $('gmail-send').disabled=!complete||!pack.to||!gmailSession.account||gmailSession.busy||!!pack.sentId;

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
 $('gmail-status').textContent=item.sentId?'Sent via Gmail to '+(item.sentTo||item.to):'';
 $('draft-text').readOnly=Boolean(item.sentId);
 for(const id of ['pack-to','pack-subject','save-pack'])$(id).disabled=Boolean(item.sentId);
 drafts=item.text;$('pack-to').value=item.to;$('pack-subject').value=item.subject;$('draft-output').hidden=false;
 $('route-detail').replaceChildren();
 if(item.portal)$('route-detail').append(link('Open candidate submission page',item.portal));
 if(item.source)$('route-detail').append(document.createTextNode(' '),link('Published contact details',item.source));
 selectDraft('email');listPacks();updateApproval();show('studio');
}
function resetPack(){pack=null;drafts=null;form.reset();syncLanguage();$('draft-output').hidden=true;listPacks();}
$('pack-list').onchange=e=>{const found=state.packs.find(item=>item.id===e.target.value);if(found)openPack(found);else resetPack();};
function createPack(data,to='',record=''){
 const item={id:uid(),record,data,to,subject:buildOutreach(data).subject,text:generate(data),approved:null,copyVersion:6};
 state.packs.push(item);openPack(item);persistPack();
}
function startDraft(r,isRecruiter){
 const record=(isRecruiter?'recruiter:':'job:')+r.id;
 const found=state.packs.find(item=>item.record===record);
 if(found){openPack(found);return;}
 createPack({role:r.role||'Technical Project Manager',company:r.company,contact:r.contact||'',market:r.market,lang:defaultOutreachLanguage(r),audience:isRecruiter?'recruiter':'company',variant:state.variants[0].id,description:isRecruiter?[r.focus,r.notes].filter(Boolean).join('\n'):r.description,opening:''},r.email||'',record);
}
form.onsubmit=e=>{
 e.preventDefault();syncLanguage();const data=Object.fromEntries(new FormData(form));
 if(!pack||pack.sentId){createPack(data);return;}
 if(!confirm('Replace the three drafts using this brief? Your current edits and approval will be replaced.'))return;
 if(data.company!==pack.data.company||data.contact!==pack.data.contact){createPack(data);return;}
 pack.data=data;pack.reviews={};pack.text=generate(data);pack.approved=null;openPack(pack);persistPack();
};
form.oninput=e=>{if(e.target===form.elements.market||e.target===form.elements.company)form.elements.lang.value=defaultOutreachLanguage({market:form.elements.market.value,company:form.elements.company.value});syncLanguage();if(pack){pack.approved=null;save();listPacks();$('draft-output').hidden=true;}};
$('draft-text').oninput=e=>{if(pack.sentId)return;if(pack.reviews)delete pack.reviews[activeDraft];pack.text[activeDraft]=e.target.value;persistPack();};
for(const [id,key] of [['pack-to','to'],['pack-subject','subject']])$(id).oninput=e=>{pack.reviews={};pack[key]=e.target.value;persistPack();};
$('save-pack').onclick=()=>{
 pack.text[activeDraft]=$('draft-text').value;
 save();$('review-state').textContent='Draft saved locally.';
};
$('approve-part').onclick=()=>{
 if(!$('pack-to').reportValidity()||!$('pack-subject').reportValidity()||!pack.text[activeDraft].trim())return;
 if(activeDraft==='email'&&pack.text.email!==signedEmail(pack.text.email)){
  pack.text.email=signedEmail(pack.text.email);selectDraft('email');persistPack();notify('Signature restored. Review the email before approving.');return;
 }
 pack.reviews||={};pack.reviews[activeDraft]=approvalValue(pack,activeDraft);
 pack.approved=docKinds.every(k=>isApproved(pack,k))?snapshot(pack):null;
 persistPack();
};
$('open-email').onclick=()=>{
 if(!pack||!docKinds.every(k=>isApproved(pack,k)))return;
 if(!pack.to&&pack.portal){download('Jamie-Morgan-Application.docx','application/vnd.openxmlformats-officedocument.wordprocessingml.document',wordDocument(pack.text.letter+'\n\n'+pack.text.cv));return;}
 download('Jamie-Morgan-Application.eml','message/rfc822',reviewedMessage(pack,true));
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
 item.text.email=signedEmail(item.text.email);
 if(item.approved!==snapshot(item))item.approved=null;
}
function refreshCvWording(){for(const item of state.packs)hydrate(item);}
refreshCvWording();
syncLanguage();
save();
listPacks();
