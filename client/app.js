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
 jobs:[{id:'demo-job',role:'Technical Delivery Manager',company:'Example Studio',market:'Spain',description:'Lead software releases and coordinate a distributed engineering team.',url:'https://example.com/jobs/delivery',sponsor:'Unknown',evidence:'',sourceCheck:'Matched on employer or authorised recruiter site',officialUrl:'https://example.com/jobs/delivery',sourceNote:'Fictional source match for the demo.',stage:'Saved'}, fictionalInterviewJob()],interviewRounds:fictionalInterviewRounds(),variants:[{id:'core',name:'Technical PM · Core',body:core}]
});
let state=readWorkspace()||(customPreview?{recruiters:[],jobs:[],variants:[],packs:[]}:defaults()), editing, activeDraft='email', drafts=null, recipient='', subject='', toastTimer;
if(customPreview&&state.onboardingRole!==previewSetup.profile.role){
 state.onboardingRole=previewSetup.profile.role;
 state.searchProfile={...state.searchProfile,role:state.onboardingRole};
}
state.companies ||= [];
// Show a temporary workspace status message and replace any previous dismissal timer.
function notify(message){$('toast').textContent=message;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').textContent='',4500);}
// Persist the workspace through the storage layer, refresh the save indicator, and redraw record lists.
function save(){
 const kept=writeWorkspace(state);
 renderWorkspaceStatus();
 render();
 return kept;
}
// Update the storage indicator for the current edition or sync state.
function renderWorkspaceStatus(){
 $('sync-status').textContent=workspaceStorageMessage||(hostedDemo?'Temporary browser cache':'Local browser storage');
}
$('demo-notice').hidden=!hostedDemo;
renderWorkspaceStatus();
// Create a text-safe DOM element with an optional class for workspace rendering.
function node(tag, value, cls){const el=document.createElement(tag);if(value!==undefined)el.textContent=value;if(cls)el.className=cls;return el;}
// Create a button that invokes the supplied action without submitting a parent form.
function button(label,action){const el=node('button',label);el.type='button';el.onclick=action;return el;}
// Create an external link when the URL is HTTP or HTTPS. Invalid URLs remain inert.
function link(label,href){const el=node('a',label);try{const url=new URL(href);if(['http:','https:'].includes(url.protocol)){el.href=url.href;el.target='_blank';el.rel='noopener noreferrer';}}catch{}return el;}
// Append choices to a native select using the same string for label and value.
function options(select,values){for(const value of values)select.add(new Option(value,value));}
// Generate a record identifier for use in saved data and cross-record links.
function uid(){return globalThis.crypto?.randomUUID?.() ?? String(Date.now())+'-'+Math.random();}
const pages={
 dashboard:['Dashboard','See what needs attention and track how your search is progressing.'],
 recruiters:['Recruiter pipeline','Build relationships with technology recruiters across your target markets.'],
 companies:['Target companies','Track employers by country and decide which opportunities to prioritise.'],
 jobs:['Opportunity tracker','Search for your target role and track where you plan to apply.'],
 interviews:previewSetup?.profile.locale === 'es'
  ? ['Entrevistas','Consulta las rondas y el seguimiento de tus candidaturas.']
  : ['Interview Studio','Track each interview round and follow-up for your applications.'],
 applications:['Applications','Review listings and documents before opening each application.'],
 studio:['Application studio','Turn a job description or recruiter brief into editable application materials.'],
 profile:['CV library','Keep role-specific CV variants ready for your next application.'],
 about:['About the project','How the app is built and where your workspace data lives.']
};
// Switch the active workspace view and render the application queue when requested.
// Update the visible section before moving keyboard focus to its heading.
function show(tab,{focusHeading=true}={}){
 for(const key of Object.keys(pages))$(key).hidden=key!==tab;
 document.querySelectorAll('nav button').forEach(button=>{
  if(button.dataset.tab===tab)button.setAttribute('aria-current','page');
  else button.removeAttribute('aria-current');
 });
 const heading=$('page-title');
 [heading.textContent,$('subtitle').textContent]=pages[tab];
 if(tab==='applications')renderApplications();
 if(tab==='interviews')renderInterviewStudio();
 if(focusHeading)heading.focus();
}
document.querySelectorAll('nav button').forEach(el=>el.onclick=()=>show(el.dataset.tab));
$('dashboard-open-jobs').onclick=()=>show('jobs');
$('dashboard-open-applications').onclick=()=>show('applications');
$('dashboard-open-recruiters').onclick=()=>show('recruiters');
options($('market'),markets);options($('jobs-market'),markets);options($('draft-form').elements.market,markets);
// Identify the markets that need vacancy-specific sponsorship in the configured search.
function requiresSponsorship(market){return ['United Kingdom','Japan','Other non-EU'].includes(market);}
// Apply the work-authorisation filter using the listing’s market and recorded evidence.
function meetsWorkAuthorisation(job){
 return job.market!=='Location unverified'&&(!requiresSponsorship(job.market)||job.sponsor===sponsorship[1]&&Boolean(job.evidence?.trim()));
}
// Render records and copy column names into the mobile cell labels.
function table(tbody, rows, count, empty){
 tbody.replaceChildren();for(const cells of rows){const tr=node('tr');for(const content of cells){const td=node('td');td.dataset.label=tbody.closest('table').tHead.rows[0].cells[tr.cells.length].textContent;td.append(...(Array.isArray(content)?content:[content]));tr.append(td);}if(tr.querySelector('.contacted-badge'))tr.classList.add('recruiter-contacted');tbody.append(tr);}
 if(!rows.length){const td=node('td',empty,'muted');td.colSpan=count;const tr=node('tr');tr.append(td);tbody.append(tr);}
}
// Filter the directory and derive contact badges from saved sends and recruiter stages.
function recruiters(){
 const records=state.recruiters.filter(r=>(!$('market').value||r.market===$('market').value)&&[r.company,r.contact,r.focus,r.email,r.notes].join(' ').toLowerCase().includes($('query').value.toLowerCase()));
 const sent=sentWorkspaceRecords(state.packs||[]);
 const contacted=r=>recruiterContacted(r,sent);
 records.sort((a,b)=>Number(contacted(a))-Number(contacted(b))||Number(Boolean(b.contact))-Number(Boolean(a.contact)));
 table($('recruiter-rows'),records.map(r=>[
  [...(contacted(r)?[node('span',r.stage==='Replied'?'✓ Replied':'✓ Contacted','contacted-badge'),node('br')]:[]),node('strong',r.contact||r.company),node('br'),r.url?link(r.contact?r.company:'Agency source',r.url):node('small',r.contact?r.company:''),...(r.email?[node('br'),node('small',r.email+(r.contact?' · direct work email':' · agency inbox'))]:[]),...(r.source?[node('br'),link(r.desk||'Contact source',r.source),node('small',r.phone?' · '+r.phone:'')]:[])],
  r.market,r.focus,node('span',contacted(r)&&['To contact','Drafted'].includes(r.stage)?'Contacted':r.stage,'pill'),
  [button(contacted(r)?'View outreach':'Draft',()=>startDraft(r,true)),document.createTextNode(' '),button('Edit',()=>edit('recruiters',r)),document.createTextNode(' '),button('Preview CV PDF',()=>{if(!requireCandidateProfile())return;startDraft(r,true);selectDraft('cv');openCvPreview();})]
 ]),5,'No recruiters match these filters.');
 $('metrics').replaceChildren(...[['Recruiter records',state.recruiters.length],['Ready to contact',state.recruiters.filter(r=>!contacted(r)&&['To contact','Drafted'].includes(r.stage)).length],['Replies',state.recruiters.filter(r=>r.stage==='Replied').length]].map(([label,n])=>{const el=node('article',label);el.append(node('strong',n));return el;}));
}
// Render the company index, including available careers feeds and their last successful check.
function companies(){
 const records=[...state.companies].sort((a,b)=>a.country.localeCompare(b.country)||a.name.localeCompare(b.name));
 table($('company-rows'),records.map(company=>[
  [node('strong',company.name),node('br'),node('small',company.focus||''),...(company.careers?[node('br'),link('Careers site',company.careers)]:[]),
   ...(company.boardCheck?.slug===careersFeedKey(companyCareersFeed(company))&&company.boardCheck?.checkedAt?[node('br'),node('small','Careers feed checked '+company.boardCheck.checkedAt.slice(0,10))]:[])],
  company.country,node('span',company.preference,'pill'),
  [node('strong',company.contact||'Contact to verify'),node('br'),node('small',[company.contactRole,company.email].filter(Boolean).join(' · ')),
   ...(company.source?[node('br'),link('Contact source',company.source)]:[]),
   ...(company.checked?[node('br'),node('small','Checked '+company.checked)]:[])],
  [button('Edit',()=>edit('companies',company)),
   ...(careersFeedKey(companyCareersFeed(company))&&company.preference!=='Exclude'?[document.createTextNode(' '),button('Check careers feed',event=>checkCompanyBoard(company,event.currentTarget))]:[])]
 ]),5,'No target companies yet.');
}
// Render saved opportunities with current market, authorisation, and company preferences.
function jobs(){
 const filtered=state.jobs.filter(r=>(!$('jobs-market').value||r.market===$('jobs-market').value)&&(!$('supported').checked||meetsWorkAuthorisation(r)));
 const companyPreferences=buildCompanyPreferences(state.companies);
 const records=prioritiseCompanyJobs(filtered,state.companies);
 table($('job-rows'),records.map(r=>[
  [r.url?link(r.role,r.url):node('strong',r.role),node('br'),node('small',r.company),...(companyPreference(r,companyPreferences)?[node('br'),node('small',companyPreference(r,companyPreferences)+' company')]:[])],r.market,
  [node('span',r.sponsor,'pill '+(r.sponsor===sponsorship[1]?'positive':r.sponsor===sponsorship[2]?'negative':'')),node('small',r.evidence,'evidence')],
  r.stage,[button('Continue in Applications',()=>goToApplication(r)),document.createTextNode(' '),button('Edit',()=>edit('jobs',r))]
 ]),5,'No matching opportunities. Add a vacancy or scan a public job board below.');
}
// Refresh recruiter, opportunity, and CV variant controls after workspace data changes.
function render(){
 renderDashboard();recruiters();jobs();companies();
 const select=$('variant'),selected=select.value;
 select.replaceChildren();if(customPreview)select.add(new Option('Candidate profile',''));for(const v of state.variants)select.add(new Option(v.name,v.id));if(customPreview||state.variants.some(v=>v.id===selected))select.value=selected;
 $('variants').replaceChildren(...state.variants.map(v=>{const row=node('div',undefined,'record');row.append(node('strong',v.name),button('Edit',()=>edit('variants',v)));return row;}));
}
$('query').oninput=recruiters;$('market').onchange=recruiters;$('jobs-market').onchange=jobs;$('supported').onchange=jobs;
const sourceChecks=['Unverified','Matched on employer or authorised recruiter site','Verified official application form','Closed or removed','Company or listing details conflict'];
const schemas={
 companies:[['name','Company name','text',true],['country','Country','text',true],['market','Opportunity market',markets],
  ['focus','What the company does','area'],['careers','Careers page','url'],['board','Greenhouse or Ashby board URL'],['preference','Preference',companyPreferences],
  ['contact','Hiring contact'],['contactRole','Contact role'],['email','Published work email','email'],
  ['source','Contact source URL','url'],['checked','Last checked','date']],
 recruiters:[['company','Agency / company','text',true],['contact','Recruiter name'],['market','Market',markets],['focus','Specialty'],['email','Published email','email'],['portal','Application form URL (HTTPS)','url'],['url','Source URL','url'],['stage','Outreach stage',recruiterStages],['notes','Notes','area']],
 jobs:[['role','Role','text',true],['company','Company','text',true],['market','Market',markets],['url','Posting URL','url'],['sponsor','Sponsorship',sponsorship],['evidence','Exact visa wording or source note','area'],['sourceCheck','Source verification',sourceChecks],['officialUrl','Official posting or application URL','url'],['sourceNote','Source evidence','area'],['stage','Application stage',jobStages],['description','Job description','area']],
 variants:[['name','Variant name','text',true],['body','CV text','area',true]]
};
// Open the shared record editor. The optional callback runs after the record is saved.
function edit(kind,current={},isNew=false,afterSave){
 editing={kind,current,isNew:isNew||!current.id,afterSave};$('dialog-title').textContent=(editing.isNew?'Add ':'Edit ')+({companies:'company',recruiters:'recruiter',jobs:'opportunity',variants:'CV variant'}[kind]);
 $('fields').replaceChildren(...schemas[kind].map(([key,label,type='text',required])=>{
  const wrap=node('label',label),input=node(Array.isArray(type)?'select':type==='area'?'textarea':'input');
  if(Array.isArray(type))options(input,type);else if(type==='area')input.rows=key==='body'?13:4;else input.type=type;
  input.name=key;input.required=Boolean(required);if(current[key]!==undefined)input.value=current[key];wrap.append(input);return wrap;
 }));$('remove').hidden=editing.isNew||(kind==='variants'&&state.variants.length===1);$('dialog').showModal();
}
// Validate record fields and update the workspace before invoking the editor callback.
$('record-form').onsubmit=e=>{
 e.preventDefault();const {kind,current,isNew,afterSave}=editing;
 const values=Object.fromEntries([...new FormData(e.currentTarget)].map(([key,value])=>[key,value.trim()]));
 if(kind==='recruiters'&&values.portal&&!formURL(values.portal)){notify('Use an HTTPS application form URL.');return;}
 if(kind==='companies'&&values.board&&!careersFeed(values.board)){notify('Use a Greenhouse or Ashby board URL.');return;}
 if(kind==='companies'&&state.companies.some(company=>company.id!==current.id&&companyKey(company.name,company.market)===companyKey(values.name,values.market))){notify('This company is already tracked in that market.');return;}
 if(kind==='jobs'&&values.sponsor!==sponsorship[0]&&!values.evidence){notify('Add source evidence for this sponsorship status.');return;}
 const duplicate=isNew&&kind==='jobs'&&values.url&&state.jobs.some(j=>j.url===values.url);
 if(duplicate){notify('That posting URL is already tracked.');return;}
 const record={...current,...values,id:isNew?uid():current.id};
 recordDashboardProgress(kind,current,record);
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
 afterSave?.(record);
};
$('add-company').onclick=()=>edit('companies',{preference:'Watch'});
$('cancel').onclick=()=>$('dialog').close();
$('remove').onclick=()=>{if(!window.confirm('Delete this record?'))return;state[editing.kind]=state[editing.kind].filter(r=>r.id!==editing.current.id);$('dialog').close();save();};
$('add-recruiter').onclick=()=>edit('recruiters');$('add-job').onclick=()=>edit('jobs');$('add-variant').onclick=()=>edit('variants');
// Set the active document, update its approval display, and load its text into the editor.
function selectDraft(kind){if(!drafts)return;activeDraft=kind;$('cv-actions').hidden=kind!=='cv';if(pack)updateApproval();$('draft-text').value=drafts[kind];$('draft-status').textContent='';document.querySelectorAll('[data-draft]').forEach(el=>{el.classList.toggle('primary',el.dataset.draft===kind);el.setAttribute('aria-pressed',String(el.dataset.draft===kind));});}
document.querySelectorAll('[data-draft]').forEach(el=>el.onclick=()=>selectDraft(el.dataset.draft));
$('draft-text').oninput=e=>{drafts[activeDraft]=e.target.value;};
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText($('draft-text').value);$('draft-status').textContent='Copied';}catch{$('draft-text').select();$('draft-status').textContent='Text selected. Use your browser’s copy command.';}};
// Download document bytes and free the temporary browser URL after it has been handed off.
function download(name,mime,body){const url=URL.createObjectURL(new Blob([body],{type:mime}));const el=node('a');el.href=url;el.download=name;el.click();setTimeout(()=>URL.revokeObjectURL(url),2000);}
$('download-draft').onclick=()=>{if(currentCandidateDraft(pack))download(exportStem()+'-'+activeDraft+'.txt','text/plain;charset=utf-8',drafts[activeDraft]);};
// Export a snapshot the user can retain or transfer to a compatible workspace.
$('backup').onclick=()=>download('lodestar-backup.json','application/json',backupJSON(state,customPreview?'custom':'sample'));
const csvCell=value=>'"'+String(value??'').replace(/^[\s]*[=+@-]/,"'$&").replaceAll('"','""')+'"';
$('export').onclick=()=>{const keys=schemas.recruiters.map(([key])=>key);download('recruiters.csv','text/csv;charset=utf-8',[keys,...state.recruiters.map(r=>keys.map(k=>r[k]))].map(row=>row.map(csvCell).join(',')).join('\r\n'));};
// Open the same import panel from every workspace view.
$('open-workspace-import').onclick=()=>{
 show('profile');
 $('workspace-import').open=true;
 $('restore').focus();
};

// Validate a detached backup before the confirmation prompt or any workspace write.
$('restore').onchange=async event=>{
 const input=event.currentTarget;
 const file=input.files[0];
 if(!file)return;
 input.disabled=true;
 try{
  const spanish=previewSetup?.profile.locale==='es';
  let candidate;
  try{
   if(file.size>8*1024*1024)throw Error('Backup too large.');
   candidate=parseWorkspaceBackup(await file.text(),customPreview?'custom':'sample',schemas,
    {allowPrivate:Boolean(workspaceDiskWriter)});
  }catch{
   notify(spanish?'Elige una copia válida para este espacio. Abre tu espacio personal con el iniciador para importar una copia del sitio privado.':
    'Choose a valid backup for this workspace. Open your personal workspace with the launcher to import a private-site backup.');
   return;
  }
  const {recruiters,jobs,variants,packs}=candidate;
  const summary=spanish
   ? `Contactos ${recruiters.length} · Ofertas ${jobs.length} · CV ${variants.length} · Paquetes de candidatura ${packs.length}\n\n¿Sustituir el espacio actual? Las ofertas y los borradores importados se vuelven a aprobar.`
   : `Recruiters ${recruiters.length} · Opportunities ${jobs.length} · CVs ${variants.length} · Application packs ${packs.length}\n\nReplace this workspace? Imported drafts and listings need fresh approval.`;
  if(!window.confirm(summary))return;
  if(customPreview){
   candidate.onboardingRole=previewSetup.profile.role;
   candidate.searchProfile ||= {role:candidate.onboardingRole};
   // The hosted edition stores CV variants and drafts without a setup profile.
   if(state.candidateProfile && !candidate.candidateProfile){
    candidate.candidateProfile=state.candidateProfile;
    candidate.candidateRevision=state.candidateRevision || 0;
   }
   for(const item of packs)item.profileRevision ??= candidate.candidateRevision || 0;
  }
  candidate.autoRefreshPriority=state.autoRefreshPriority===true;
  const replaceWorkspace=next=>{
   state=next;
   resetPack();
   render();
   renderWorkspaceStatus();
   renderSearchProfile();
   renderPriorityResults();
   if(customPreview)renderCandidateProfile();
  };
  const restored=workspaceDiskWriter
   ? await restoreDiskWorkspace(candidate)
   : restoreWorkspaceBackup(candidate,writeWorkspace,replaceWorkspace);
  if(workspaceDiskWriter&&restored)replaceWorkspace(candidate);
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
 const openingProfile = ['#profile', '#linkedin-import'].includes(globalThis.location?.hash);
 show(openingProfile ? 'profile' : 'dashboard',{focusHeading:false});
}
