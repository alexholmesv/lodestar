'use strict';

const submittedJobStages=['Applied','Interview','Offer'];

function sentWorkspaceRecords(packs){
 return new Set(packs.filter(pack=>pack.sentId).map(pack=>pack.record));
}

function recruiterContacted(recruiter,sent){
 return recruiter.contactRecorded===true||sent.has('recruiter:'+recruiter.id)||
  ['Contacted','Replied'].includes(recruiter.stage);
}

// Preserve confirmed progress when the current stage moves on or closes.
function recordDashboardProgress(kind,previous,next){
 const reached=stage=>previous.stage===stage||next.stage===stage;
 if(kind==='jobs'){
  if(submittedJobStages.some(reached))next.applicationRecorded=true;
  if(reached('Interview'))next.interviewRecorded=true;
  if(reached('Offer'))next.offerRecorded=true;
 }
 if(kind==='recruiters'){
  if(reached('Contacted')||reached('Replied'))next.contactRecorded=true;
  if(reached('Replied'))next.replyRecorded=true;
 }
}

// Count one record per milestone, including older workspaces that use stage alone.
function dashboardTotals(workspace){
 const sent=sentWorkspaceRecords(workspace.packs||[]);
 const applicationReplies = new Set((workspace.applicationEvents || [])
  .filter(event => event.kind === 'employer-reply').map(event => event.jobId));
 const rounds = interviewMilestones(workspace);
 const totals={opportunities:0,applied:0,applicationReplies:0,interviews:0,
  scheduledRounds:rounds.scheduled,attendedRounds:rounds.attended,offers:0,toContact:0,contacted:0,replied:0};
 for(const job of workspace.jobs){
  const applied=job.applicationRecorded===true||Boolean(job.submittedAt)||
   submittedJobStages.includes(job.stage)||sent.has('job:'+job.id);
  if(applied){
   totals.applied++;
   if(applicationReplies.has(job.id))totals.applicationReplies++;
  }
  if(!applied&&['Saved','Drafting'].includes(job.stage)&&job.sourceCheck!=='Closed or removed')totals.opportunities++;
  if(job.interviewRecorded===true||job.stage==='Interview'||rounds.reached.has(job.id))totals.interviews++;
  if(job.offerRecorded===true||job.stage==='Offer')totals.offers++;
 }
 for(const recruiter of workspace.recruiters){
  if(recruiterContacted(recruiter,sent))totals.contacted++;
  else if(['To contact','Drafted'].includes(recruiter.stage))totals.toContact++;
  if(recruiter.replyRecorded===true||recruiter.stage==='Replied')totals.replied++;
 }
 return totals;
}

// Render metrics without reading filters from the recruiter or opportunity views.
function renderDashboard(){
 const totals=dashboardTotals(state);
 for(const [id,items] of [
  ['dashboard-applications',[
   ['Open saved opportunities','opportunities'],['Applications submitted','applied'],
   [previewSetup?.profile.locale === 'es' ? 'Candidaturas con respuesta' : 'Applications with a reply','applicationReplies'],
   ['Applications that reached interview','interviews'],['Offers recorded','offers'],
   [previewSetup?.profile.locale === 'es' ? 'Rondas programadas' : 'Interview rounds scheduled','scheduledRounds'],
   [previewSetup?.profile.locale === 'es' ? 'Rondas realizadas' : 'Interview rounds attended','attendedRounds']
  ]],
  ['dashboard-outreach',[
   ['Recruiters to contact','toContact'],['Recruiters contacted','contacted'],['Recruiters who replied','replied']
  ]]
 ]){
  $(id).replaceChildren(...items.map(([label,key])=>{
   const tile=node('article',label);
   tile.append(node('strong',totals[key]));
   return tile;
  }));
 }
}
