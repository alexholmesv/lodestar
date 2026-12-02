'use strict';

const priorityRefreshInterval=24*60*60*1000;
const priorityRefreshButton=$('refresh-priority');
const autoRefreshPriority=$('auto-refresh-priority');
let priorityRefreshRunning=false;

function prioritySources(companies){
 return companies.flatMap(company=>{
  const feed=companyCareersFeed(company);
  return company.preference==='Priority'&&feed?[{company,feed,key:careersFeedKey(feed)}]:[];
 });
}

function priorityResult(company,key){
 return company.priorityFeed?.key===key?company.priorityFeed:null;
}

function renderPriorityResults(){
 const container=$('priority-refresh-results');
 container.replaceChildren();
 const seen=new Set();
 const profile=getSearchProfile();
 for(const {company,key} of prioritySources(state.companies)){
  const snapshot=priorityResult(company,key);
  const hits=(snapshot?.matches||[]).filter(job=>
   matchSearchProfile(job.role,job.description,profile).matches&&
   !state.jobs.some(saved=>saved.url===job.url));
  for(const record of prioritiseCompanyJobs(hits,state.companies,true)){
   if(seen.has(record.url))continue;
   seen.add(record.url);
   const row=node('div',undefined,'record');
   const summary=node('div');
   summary.append(link(record.role,record.url),node('p',[company.name,record.location,record.sponsor].filter(Boolean).join(' · '),'muted'));
   if(record.evidence)summary.append(node('small',record.evidence,'evidence'));
   const action=button('Prepare application',()=>edit('jobs',record,true,saved=>{
    show('jobs');
    showPreparedOpportunity(saved);
    renderPriorityResults();
   }));
   row.append(summary,action);
   container.append(row);
  }
 }
}

// Failed feeds keep their last successful snapshot. Attempts are spaced even on failure.
async function refreshPriorityCompanies(force=false) {
 if(priorityRefreshRunning||(hostedDemo&&previewSetup&&previewSetup.expiresAt<=Date.now()))return;
 const workspace=state;
 const now=Date.now();
 const sources=prioritySources(workspace.companies).filter(({company,key})=>
  force||!priorityResult(company,key)||now-priorityResult(company,key).attemptedAt>=priorityRefreshInterval);
 if(!sources.length){
  if(force)$('priority-refresh-status').textContent='Add a supported careers feed to a priority company to check it here.';
  return;
 }
 priorityRefreshRunning=true;
 priorityRefreshButton.disabled=true;
 $('priority-refresh-status').textContent='Checking priority companies…';
 let succeeded=0, failed=0;
 const profile=getSearchProfile();
 try{
  for(const {company,feed,key} of sources){
   if(state!==workspace||(!force&&!workspace.autoRefreshPriority))break;
   let matches;
   try{
    const result=await readCareersFeed(feed,company,profile);
    matches=result.matching.slice(0,20);
   }catch{}
   if(state!==workspace)break;
   const current=workspace.companies.find(entry=>entry.id===company.id);
   if(current?.preference!=='Priority'||careersFeedKey(companyCareersFeed(current))!==key)continue;
   const previous=priorityResult(current,key);
   current.priorityFeed={key,attemptedAt:now,matches:matches??previous?.matches??[]};
   if(matches){
    current.boardCheck={slug:key,checkedAt:new Date().toISOString()};
    succeeded++;
   }else failed++;
   save();
  }
  $('priority-refresh-status').textContent=`${succeeded} checked. ${failed} unavailable. Previous results are kept when a source fails.`;
  renderPriorityResults();
 }finally{
  priorityRefreshRunning=false;
  priorityRefreshButton.disabled=false;
 }
}

priorityRefreshButton.onclick=()=>refreshPriorityCompanies(true);
autoRefreshPriority.checked=Boolean(state.autoRefreshPriority);
autoRefreshPriority.onchange=()=>{
 state.autoRefreshPriority=autoRefreshPriority.checked;
 save();
 if(state.autoRefreshPriority)refreshPriorityCompanies();
};
function checkPriorityWhenVisible(){
 if(state.autoRefreshPriority&&!document.hidden)refreshPriorityCompanies();
}
document.addEventListener('visibilitychange',checkPriorityWhenVisible);
setInterval(checkPriorityWhenVisible,60*1000);
renderPriorityResults();
checkPriorityWhenVisible();
