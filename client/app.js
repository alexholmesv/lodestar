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
const storageKey = 'job-hunt-portfolio-demo-v1';
function load(){try{const cached=JSON.parse(localStorage.getItem(storageKey));return cached?.local || cached || defaults();}catch{return defaults();}}
let state=load(), editing, activeDraft='email', drafts=null, recipient='', subject='', toastTimer;
function notify(message){$('toast').textContent=message;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').textContent='',4500);}
function save(){
 const kept=cacheWorkspace();
 requestSync();
 render();
 return kept;
}
function node(tag, value, cls){const el=document.createElement(tag);if(value!==undefined)el.textContent=value;if(cls)el.className=cls;return el;}
function button(label,action){const el=node('button',label);el.type='button';el.onclick=action;return el;}
function link(label,href){const el=node('a',label);try{const url=new URL(href);if(['http:','https:'].includes(url.protocol)){el.href=url.href;el.target='_blank';el.rel='noopener noreferrer';}}catch{}return el;}
function options(select,values){for(const value of values)select.add(new Option(value,value));}
function uid(){return globalThis.crypto?.randomUUID?.() ?? String(Date.now())+'-'+Math.random();}
const pages={
 recruiters:['Recruiter pipeline','Build relationships with technology recruiters across your target markets.'],
 jobs:['Opportunity tracker','Find technical PM roles and keep the evidence for visa sponsorship.'],
 applications:['Applications','Review listings and documents before opening each application.'],
 studio:['Application studio','Turn a job description or recruiter brief into editable application materials.'],
 profile:['CV library','Keep role-specific CV variants ready for your next application.']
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
  [button(contacted(r)?'View outreach':'Draft',()=>startDraft(r,true)),document.createTextNode(' '),button('Edit',()=>edit('recruiters',r)),document.createTextNode(' '),button('Preview CV PDF',()=>{startDraft(r,true);selectDraft('cv');openCvPreview();})]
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
 select.replaceChildren();for(const v of state.variants)select.add(new Option(v.name,v.id));if(state.variants.some(v=>v.id===selected))select.value=selected;
 $('variants').replaceChildren(...state.variants.map(v=>{const row=node('div',undefined,'record');row.append(node('strong',v.name),button('Edit',()=>edit('variants',v)));return row;}));
}
$('query').oninput=recruiters;$('market').onchange=recruiters;$('jobs-market').onchange=jobs;$('supported').onchange=jobs;
const sourceChecks=['Unverified','Matched on employer or authorised recruiter site','Verified official application form','Closed or removed','Company or listing details conflict'];
const schemas={
 recruiters:[['company','Agency / company','text',true],['contact','Recruiter name'],['market','Market',markets],['focus','Specialty'],['email','Published email','email'],['url','Source URL','url'],['stage','Outreach stage',recruiterStages],['notes','Notes','area']],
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
 if(kind==='jobs'&&values.sponsor!==sponsorship[0]&&!values.evidence){notify('Add source evidence for this sponsorship status.');return;}
 const duplicate=isNew&&kind==='jobs'&&values.url&&state.jobs.some(j=>j.url===values.url);
 if(duplicate){notify('That posting URL is already tracked.');return;}
 const record={...current,...values,id:isNew?uid():current.id};
 if(isNew)state[kind].push(record);else state[kind][state[kind].findIndex(v=>v.id===current.id)]=record;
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
$('download-draft').onclick=()=>download('Jamie-Morgan-'+activeDraft+'.txt','text/plain;charset=utf-8',drafts[activeDraft]);
$('backup').onclick=()=>download('job-hunt-backup.json','application/json',JSON.stringify(state,null,2));
const csvCell=value=>'"'+String(value??'').replace(/^[\s]*[=+@-]/,"'$&").replaceAll('"','""')+'"';
$('export').onclick=()=>{const keys=schemas.recruiters.map(([key])=>key);download('recruiters.csv','text/csv;charset=utf-8',[keys,...state.recruiters.map(r=>keys.map(k=>r[k]))].map(row=>row.map(csvCell).join(',')).join('\r\n'));};
$('restore').onchange=async e=>{
 const file=e.target.files[0];if(!file)return;
 try{const data=JSON.parse(await file.text());const valid=Object.keys(schemas).every(kind=>Array.isArray(data[kind])&&new Set(data[kind].map(r=>r?.id)).size===data[kind].length&&data[kind].every(r=>typeof r?.id==='string'&&schemas[kind].every(([key,,type,required])=>(['sourceCheck','officialUrl','sourceNote'].includes(key)&&r[key]===undefined)||typeof r[key]==='string'&&(!required||r[key].trim())&&(!Array.isArray(type)||type.includes(r[key])))));
 if(!valid||!data.variants.length)throw Error();if(window.confirm('Replace current workspace records with this backup?')){state=data;enrichDirectory();state.packs||=[];resetPack();save();listPacks();notify('Backup restored.');}}catch{notify('This file is not a valid workspace backup.');}finally{e.target.value='';}
};
const roleSearch='("technical project manager" OR "IT project manager" OR "technical programme manager" OR "technical program manager" OR "technical delivery manager")';
function ukRecruiters(){
 $('market').value='United Kingdom';
 $('query').value='';
 recruiters();
 show('recruiters');
}
$('uk-desk').onclick=ukRecruiters;
const discovery=[
 ['Barcelona · first choice','Barcelona'],
 ['Madrid','Madrid Spain'],['Valencia','Valencia Spain'],['Málaga','(Málaga OR Malaga) Spain'],
 ['Netherlands · Japanese companies & clients','Netherlands ("Japanese company" OR "Japanese clients" OR "Japanese speaking" OR "Japan HQ")'],
 ['Western Europe','(France OR Germany OR Belgium OR Luxembourg OR Austria OR Switzerland OR Ireland OR Portugal)'],
 ['Chile · Santiago & nationwide','Chile (Santiago OR remoto)'],
 ['Japan · sponsorship','Japan ("visa sponsorship" OR "visa support" OR "ビザサポート")']
];
for(const [label,query] of discovery){
 $('search-links').append(link(label,'https://www.google.com/search?q='+encodeURIComponent(roleSearch+' '+query+' jobs')));
}
$('search-links').append(button('Find UK recruiters',ukRecruiters));
function classify(description){
 const sentences=description.split(/(?<=[.!?。])\s+|\n+/).map(s=>s.trim());
 const relevant=sentences.filter(s=>/visa|sponsor|ビザ|在留資格/i.test(s));
 const offered=relevant.find(s=>/\b(?:offer|provide|available|sponsor|supported|support provided|eligible for)\b/i.test(s)&&/visa|skilled worker/i.test(s));
 const denied=relevant.find(s=>/\b(?:no|not|cannot|unable|without|won't|do not|don’t)\b.{0,65}\b(?:visa|sponsor)|(?:visa|sponsor).{0,65}\b(?:not available|not provided|unavailable|cannot|do not|not offered|without)\b/i.test(s));
 const conditional=relevant.find(s=>/may|might|case.by.case|depending|subject to|if eligible|consider|where applicable/i.test(s));
 if(denied)return {sponsor:sponsorship[2],evidence:denied};
 if(conditional&&offered)return {sponsor:sponsorship[3],evidence:conditional};
 if(offered&&/(?:we (?:can |will )?(?:offer|provide|sponsor)|visa (?:sponsorship|support) (?:is |will be )?(?:available|provided|offered)|(?:offer|provide) visa (?:sponsorship|support))/i.test(offered))return {sponsor:sponsorship[1],evidence:offered};
 return relevant.length?{sponsor:sponsorship[3],evidence:relevant[0]}:{sponsor:sponsorship[0],evidence:''};
}
function plain(html){
 const parsed=new DOMParser().parseFromString(html||'','text/html');
 parsed.querySelectorAll('script,style').forEach(el=>el.remove());
 const raw=parsed.body.textContent;
 if(!/<[a-z][\s\S]*>/i.test(raw))return raw.trim();
 const decoded=new DOMParser().parseFromString(raw.replace(/<\/(?:p|div|li|h[1-6])>|<br\s*\/?>/gi,'$&\n'),'text/html');
 decoded.querySelectorAll('script,style').forEach(el=>el.remove());
 return decoded.body.textContent.trim();
}
function guessMarket(location,description){
 const locations=[['Chile',/chile|santiago/i],['Japan',/japan|tokyo|osaka|日本|東京/i],['United Kingdom',/united kingdom|\buk\b|london|england|scotland|manchester|cambridge/i],['Spain',/spain|españa|barcelona|madrid|valencia/i],['Netherlands',/netherlands|amsterdam|rotterdam|utrecht|eindhoven/i]];
 return (locations.find(([,pattern])=>pattern.test(location))||locations.find(([,pattern])=>pattern.test(description)))?.[0]||'Location unverified';
}
$('scan-form').onsubmit=async e=>{
 e.preventDefault();const form=e.currentTarget,submit=form.querySelector('button'),status=$('scan-status'),results=$('scan-results');let slug=form.elements.board.value.trim();
 try{const url=new URL(slug);if(!['boards.greenhouse.io','job-boards.greenhouse.io','boards-api.greenhouse.io'].includes(url.hostname))throw Error();slug=url.pathname.split('/').filter(Boolean).at(url.hostname==='boards-api.greenhouse.io'?2:0)||'';}catch{if(!/^[a-z0-9_-]+$/i.test(slug)){status.textContent='Enter a Greenhouse board slug or a public Greenhouse board URL.';return;}}
 if(!/^[a-z0-9_-]+$/i.test(slug)){status.textContent='This URL does not contain a board slug.';return;}
 submit.disabled=true;results.replaceChildren();status.textContent='Scanning public postings…';
 try{
  const response=await fetch('https://boards-api.greenhouse.io/v1/boards/'+encodeURIComponent(slug)+'/jobs?content=true',{signal:AbortSignal.timeout(15000)});
  if(!response.ok)throw Error('HTTP '+response.status);
  const data=await response.json();
  const hits=data.jobs.filter(j=>/(?:project|program(?:me)?|delivery|implementation) (?:manager|lead)|(?:manager|lead)[, –-]+(?:technical )?(?:project|program(?:me)?|delivery|implementation)/i.test(j.title));
  for(const j of hits){
   const description=plain(j.content),location=j.location?.name||'',market=guessMarket(location,description),company=j.company_name||slug;
   const record={role:j.title,company,market,url:j.absolute_url,description,stage:'Saved',...classify(description)};
   const row=node('div',undefined,'record'),info=node('div');
   info.append(link(j.title,j.absolute_url),node('p',[location,record.sponsor].filter(Boolean).join(' · '),'muted'));
   if(record.evidence)info.append(node('small',record.evidence,'evidence'));
   row.append(info,button('Review & save',()=>edit('jobs',record,true)));results.append(row);
  }
  status.textContent=hits.length+' potential matches across '+data.jobs.length+' public postings. Review location and visa wording before saving.';
 }catch(error){status.textContent='Could not read this board. Check its slug or add the vacancy manually.';}finally{submit.disabled=false;}
};
render();
