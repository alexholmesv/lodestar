'use strict';
const $ = id => document.getElementById(id);
const markets = ['Spain','United Kingdom','Netherlands','Other Europe','Japan','Chile','Other non-EU','Location unverified'];
const recruiterStages = ['To contact','Drafted','Contacted','Replied','Closed'];
const jobStages = ['Saved','Drafting','Applied','Interview','Offer','Closed'];
const sponsorship = ['Unknown','Explicitly offered','Explicitly unavailable','Conditional / verify','UK licence only'];
const seed = [
 ['Sample Technical Search','United Kingdom','Technology delivery','https://example.com/recruiter','recruiter@example.com'],
 ['Sample Digital Talent','Spain','Software and operations','https://example.com/talent','talent@example.com']
];
const core = `JAMIE MORGAN
Technical Project Manager | Barcelona, Spain | jamie@example.com

PROFESSIONAL PROFILE
Technical delivery lead with experience coordinating software teams and business stakeholders.

PROFESSIONAL EXPERIENCE
Technical Delivery Lead | Example Studio | 2022–Present
- Coordinated product releases, dependencies and stakeholder communications.
- Maintained a shared roadmap and issue log for a distributed engineering team.

EDUCATION
BSc Computing | Example University

TECHNICAL SKILLS
Agile delivery, requirements, project reporting and risk management.`;
const defaults = () => ({
 recruiters:seed.map(([company,market,focus,url,email=''],i)=>({id:'agency-'+i,company,market,focus,url,email,contact:'',stage:'To contact',notes:''})),
 jobs:[{id:'demo-job',role:'Technical Delivery Manager',company:'Example Studio',market:'Spain',description:'Lead software releases and coordinate a distributed engineering team.',url:'https://example.com/jobs/delivery',sponsor:'Unknown',evidence:'',sourceCheck:'Matched on employer or authorised recruiter site',officialUrl:'https://example.com/jobs/delivery',sourceNote:'Fictional source match for the demo.',stage:'Saved'}],variants:[{id:'core',name:'Technical PM · Core',body:core}]
});
let state=readWorkspace()||(customPreview?{recruiters:[],jobs:[],variants:[],packs:[]}:defaults()), editing, activeDraft='email', drafts=null, recipient='', subject='', toastTimer;
if(customPreview&&state.onboardingRole!==previewSetup.profile.role){
 state.onboardingRole=previewSetup.profile.role;
 state.searchProfile={...state.searchProfile,role:state.onboardingRole};
}
function notify(message){$('toast').textContent=message;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').textContent='',4500);}
function save(){
 const kept=writeWorkspace(state);
 renderWorkspaceStatus();
 render();
 return kept;
}
function renderWorkspaceStatus(){
 $('sync-status').textContent=hostedDemo?'Temporary browser cache':'Local browser storage';
}
$('demo-notice').hidden=!hostedDemo;
renderWorkspaceStatus();
function node(tag, value, cls){const el=document.createElement(tag);if(value!==undefined)el.textContent=value;if(cls)el.className=cls;return el;}
function button(label,action){const el=node('button',label);el.type='button';el.onclick=action;return el;}
function link(label,href){const el=node('a',label);try{const url=new URL(href);if(['http:','https:'].includes(url.protocol)){el.href=url.href;el.target='_blank';el.rel='noopener noreferrer';}}catch{}return el;}
function options(select,values){for(const value of values)select.add(new Option(value,value));}
function uid(){return globalThis.crypto?.randomUUID?.() ?? String(Date.now())+'-'+Math.random();}
const pages={
 recruiters:['Recruiter pipeline','Build relationships with technology recruiters across your target markets.'],
 jobs:['Opportunity tracker','Search for your target role and track where you plan to apply.'],
 applications:['Applications','Review listings and documents before opening each application.'],
 studio:['Application studio','Turn a job description or recruiter brief into editable application materials.'],
 profile:['CV library','Keep role-specific CV variants ready for your next application.'],
 about:['About the project','How the app is built and where your workspace data lives.']
};
function show(tab){for(const key of Object.keys(pages))$(key).hidden=key!==tab;document.querySelectorAll('nav button').forEach(el=>{if(el.dataset.tab===tab)el.setAttribute('aria-current','page');else el.removeAttribute('aria-current');});[$('page-title').textContent,$('subtitle').textContent]=pages[tab];if(tab==='applications')renderApplications();}
document.querySelectorAll('nav button').forEach(el=>el.onclick=()=>show(el.dataset.tab));
options($('market'),markets);options($('jobs-market'),markets);options($('draft-form').elements.market,markets);
function requiresSponsorship(market){return ['United Kingdom','Japan','Other non-EU'].includes(market);}
function meetsWorkAuthorisation(job){
 return job.market!=='Location unverified'&&(!requiresSponsorship(job.market)||job.sponsor===sponsorship[1]&&Boolean(job.evidence?.trim()));
}
function table(tbody, rows, count, empty){
 tbody.replaceChildren();for(const cells of rows){const tr=node('tr');for(const content of cells){const td=node('td');td.dataset.label=tbody.closest('table').tHead.rows[0].cells[tr.cells.length].textContent;td.append(...(Array.isArray(content)?content:[content]));tr.append(td);}if(tr.querySelector('.contacted-badge'))tr.classList.add('recruiter-contacted');tbody.append(tr);}
 if(!rows.length){const td=node('td',empty,'muted');td.colSpan=count;const tr=node('tr');tr.append(td);tbody.append(tr);}
}
function recruiters(){
 const records=state.recruiters.filter(r=>(!$('market').value||r.market===$('market').value)&&[r.company,r.contact,r.focus,r.email,r.notes].join(' ').toLowerCase().includes($('query').value.toLowerCase()));
 const sent=new Set((state.packs||[]).filter(item=>item.sentId).map(item=>item.record));
 const contacted=r=>sent.has('recruiter:'+r.id)||['Contacted','Replied'].includes(r.stage);
 records.sort((a,b)=>Number(contacted(a))-Number(contacted(b))||Number(Boolean(b.contact))-Number(Boolean(a.contact)));
 table($('recruiter-rows'),records.map(r=>[
  [...(contacted(r)?[node('span',r.stage==='Replied'?'✓ Replied':'✓ Contacted','contacted-badge'),node('br')]:[]),node('strong',r.contact||r.company),node('br'),r.url?link(r.contact?r.company:'Agency source',r.url):node('small',r.contact?r.company:''),...(r.email?[node('br'),node('small',r.email+(r.contact?' · direct work email':' · agency inbox'))]:[]),...(r.source?[node('br'),link(r.desk||'Contact source',r.source),node('small',r.phone?' · '+r.phone:'')]:[])],
  r.market,r.focus,node('span',contacted(r)&&['To contact','Drafted'].includes(r.stage)?'Contacted':r.stage,'pill'),
  [button(contacted(r)?'View outreach':'Draft',()=>startDraft(r,true)),document.createTextNode(' '),button('Edit',()=>edit('recruiters',r)),document.createTextNode(' '),button('Preview CV PDF',()=>{if(!requireCandidateProfile())return;startDraft(r,true);selectDraft('cv');openCvPreview();})]
 ]),5,'No recruiters match these filters.');
 $('metrics').replaceChildren(...[['Recruiter records',state.recruiters.length],['Ready to contact',state.recruiters.filter(r=>!contacted(r)&&['To contact','Drafted'].includes(r.stage)).length],['Replies',state.recruiters.filter(r=>r.stage==='Replied').length]].map(([label,n])=>{const el=node('article',label);el.append(node('strong',n));return el;}));
}
function jobs(){
 const records=state.jobs.filter(r=>(!$('jobs-market').value||r.market===$('jobs-market').value)&&(!$('supported').checked||meetsWorkAuthorisation(r)));
 table($('job-rows'),records.map(r=>[
  [r.url?link(r.role,r.url):node('strong',r.role),node('br'),node('small',r.company)],r.market,
  [node('span',r.sponsor,'pill '+(r.sponsor===sponsorship[1]?'positive':r.sponsor===sponsorship[2]?'negative':'')),node('small',r.evidence,'evidence')],
  r.stage,[button('Review application',()=>{show('applications');document.getElementById('application-'+r.id)?.scrollIntoView({block:'nearest'});}),document.createTextNode(' '),button('Edit',()=>edit('jobs',r))]
 ]),5,'No matching opportunities. Add a vacancy or scan a public job board below.');
}
function render(){
 recruiters();jobs();
 const select=$('variant'),selected=select.value;
 select.replaceChildren();if(customPreview)select.add(new Option('Candidate profile',''));for(const v of state.variants)select.add(new Option(v.name,v.id));if(customPreview||state.variants.some(v=>v.id===selected))select.value=selected;
 $('variants').replaceChildren(...state.variants.map(v=>{const row=node('div',undefined,'record');row.append(node('strong',v.name),button('Edit',()=>edit('variants',v)));return row;}));
}
$('query').oninput=recruiters;$('market').onchange=recruiters;$('jobs-market').onchange=jobs;$('supported').onchange=jobs;
const sourceChecks=['Unverified','Matched on employer or authorised recruiter site','Verified official application form','Closed or removed','Company or listing details conflict'];
const schemas={
 recruiters:[['company','Agency / company','text',true],['contact','Recruiter name'],['market','Market',markets],['focus','Specialty'],['email','Published email','email'],['portal','Application form URL (HTTPS)','url'],['url','Source URL','url'],['stage','Outreach stage',recruiterStages],['notes','Notes','area']],
 jobs:[['role','Role','text',true],['company','Company','text',true],['market','Market',markets],['url','Posting URL','url'],['sponsor','Sponsorship',sponsorship],['evidence','Exact visa wording or source note','area'],['sourceCheck','Source verification',sourceChecks],['officialUrl','Official posting or application URL','url'],['sourceNote','Source evidence','area'],['stage','Application stage',jobStages],['description','Job description','area']],
 variants:[['name','Variant name','text',true],['body','CV text','area',true]]
};
function edit(kind,current={},isNew=false){
 editing={kind,current,isNew:isNew||!current.id};$('dialog-title').textContent=(editing.isNew?'Add ':'Edit ')+({recruiters:'recruiter',jobs:'opportunity',variants:'CV variant'}[kind]);
 $('fields').replaceChildren(...schemas[kind].map(([key,label,type='text',required])=>{
  const wrap=node('label',label),input=node(Array.isArray(type)?'select':type==='area'?'textarea':'input');
  if(Array.isArray(type))options(input,type);else if(type==='area')input.rows=key==='body'?13:4;else input.type=type;
  input.name=key;input.required=Boolean(required);if(current[key]!==undefined)input.value=current[key];wrap.append(input);return wrap;
 }));$('remove').hidden=editing.isNew||(kind==='variants'&&state.variants.length===1);$('dialog').showModal();
}
$('record-form').onsubmit=e=>{
 e.preventDefault();const {kind,current,isNew}=editing;
 const values=Object.fromEntries([...new FormData(e.currentTarget)].map(([key,value])=>[key,value.trim()]));
 if(kind==='recruiters'&&values.portal&&!formURL(values.portal)){notify('Use an HTTPS application form URL.');return;}
 if(kind==='jobs'&&values.sponsor!==sponsorship[0]&&!values.evidence){notify('Add source evidence for this sponsorship status.');return;}
 const duplicate=isNew&&kind==='jobs'&&values.url&&state.jobs.some(j=>j.url===values.url);
 if(duplicate){notify('That posting URL is already tracked.');return;}
 const record={...current,...values,id:isNew?uid():current.id};
 if(isNew)state[kind].push(record);else state[kind][state[kind].findIndex(v=>v.id===current.id)]=record;
 if(kind==='recruiters'&&!isNew&&(current.portal!==record.portal||current.email!==record.email)){
  for(const item of state.packs.filter(item=>item.record==='recruiter:'+record.id&&!item.sentId)){
   item.portal=record.portal;
   if(current.email!==record.email)item.to=record.email;
   item.reviews={};item.approved=null;
  }
  resetPack();
 }
 $('dialog').close();save();
};
$('cancel').onclick=()=>$('dialog').close();
$('remove').onclick=()=>{if(!window.confirm('Delete this record?'))return;state[editing.kind]=state[editing.kind].filter(r=>r.id!==editing.current.id);$('dialog').close();save();};
$('add-recruiter').onclick=()=>edit('recruiters');$('add-job').onclick=()=>edit('jobs');$('add-variant').onclick=()=>edit('variants');
function selectDraft(kind){if(!drafts)return;activeDraft=kind;$('cv-actions').hidden=kind!=='cv';if(pack)updateApproval();$('draft-text').value=drafts[kind];$('draft-status').textContent='';document.querySelectorAll('[data-draft]').forEach(el=>{el.classList.toggle('primary',el.dataset.draft===kind);el.setAttribute('aria-pressed',String(el.dataset.draft===kind));});}
document.querySelectorAll('[data-draft]').forEach(el=>el.onclick=()=>selectDraft(el.dataset.draft));
$('draft-text').oninput=e=>{drafts[activeDraft]=e.target.value;};
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText($('draft-text').value);$('draft-status').textContent='Copied';}catch{$('draft-text').select();$('draft-status').textContent='Text selected. Use your browser’s copy command.';}};
function download(name,mime,body){const url=URL.createObjectURL(new Blob([body],{type:mime}));const el=node('a');el.href=url;el.download=name;el.click();setTimeout(()=>URL.revokeObjectURL(url),2000);}
$('download-draft').onclick=()=>{if(currentCandidateDraft(pack))download(exportStem()+'-'+activeDraft+'.txt','text/plain;charset=utf-8',drafts[activeDraft]);};
$('backup').onclick=()=>download('lodestar-backup.json','application/json',backupJSON(state,customPreview?'custom':'sample'));
const csvCell=value=>'"'+String(value??'').replace(/^[\s]*[=+@-]/,"'$&").replaceAll('"','""')+'"';
$('export').onclick=()=>{const keys=schemas.recruiters.map(([key])=>key);download('recruiters.csv','text/csv;charset=utf-8',[keys,...state.recruiters.map(r=>keys.map(k=>r[k]))].map(row=>row.map(csvCell).join(',')).join('\r\n'));};
$('restore').onchange=async event=>{
 const input=event.currentTarget;
 const file=input.files[0];
 if(!file)return;
 input.disabled=true;
 try{
  let candidate;
  try{candidate=parseWorkspaceBackup(await file.text(),customPreview?'custom':'sample',schemas);}
  catch{notify('Choose a valid Lodestar backup from this workspace mode.');return;}
  if(!window.confirm('Replace this workspace with the backup? Imported drafts and listings will need fresh approval.'))return;
  if(customPreview){
   candidate.onboardingRole=previewSetup.profile.role;
   candidate.searchProfile ||= {role:candidate.onboardingRole};
  }
  const restored=restoreWorkspaceBackup(candidate,writeWorkspace,next=>{
   state=next;
   resetPack();
   render();
   renderWorkspaceStatus();
   renderSearchProfile();
   if(customPreview)renderCandidateProfile();
  });
  notify(restored?'Backup restored. Review imported drafts before using them.':'The browser could not save the import. Your current workspace was kept.');
 }finally{
  input.value='';
  input.disabled=false;
 }
};
render();
if(customPreview){
 $('sample-recruiter-note').hidden=true;
 $('candidate-name').textContent=state.candidateProfile?.name||previewSetup.profile.name||'Your workspace';
 show('jobs');
}
