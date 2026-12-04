'use strict';
const formDocumentType='application/vnd.openxmlformats-officedocument.wordprocessingml.document';
// Look up the saved pack and pass current listing evidence into the approval rules.
function applicationState(job) {
 const item = state.packs.find(pack => pack.record === 'job:' + job.id);
 return reviewApplication(job, item, screenPosting(job));
}

// Render the original listing and its sponsorship evidence for review.
function applicationListingDetails(job, screen) {
 const details = node('details');
 details.append(
  node('summary', 'Read listing and sponsorship details'),
  node('p', job.description || 'Open the original posting for the requirements.')
 );
 const evidence = [job.sponsor, job.evidence, job.sourceCheck, job.officialUrl, job.sourceNote]
  .filter(Boolean).join(' · ');
 if (evidence) details.append(node('p', evidence));
 if (formURL(job.url)) details.append(link('Original posting', job.url));

 const reasons = node('ul');
 for (const reason of screen.reasons) reasons.append(node('li', reason));
 if (screen.reasons.length) details.append(reasons);
 return details;
}

// Render the three review states. The supplied rule result determines readiness.
function applicationReviewSteps(review) {
 const steps = node('ol', undefined, 'application-review-steps');
 const documentsReady = review.cv && review.letter;
 const documentProgress = Number(review.cv) + Number(review.letter);
 const items = [
  ['Listing', review.listing ? 'Approved' : 'Needs review', review.listing],
  ['CV and cover letter', documentsReady ? 'Approved' : documentProgress + ' of 2 approved', documentsReady],
  ['Employer form', review.ready ? 'Ready to open' : 'Waiting for review', review.ready]
 ];
 for (const [label, status, complete] of items) {
  const step = node('li');
  step.dataset.complete = String(complete);
  step.append(node('strong', label), node('small', status));
  steps.append(step);
 }
 return steps;
}

// Recognise submitted records that have advanced or closed since they were sent.
function applicationInHistory(job){
 return ['Applied','Interview','Offer'].includes(job.stage)||job.applicationRecorded===true||Boolean(job.submittedAt);
}

function nextApplicationAction(review){
 if(!review.screen.canApply)return 'source';
 if(!review.listing)return 'listing';
 if(!review.cv||!review.letter)return 'documents';
 return review.ready?'apply':'source';
}

// Show the next action first and keep other valid actions available on demand.
function applicationReviewActions(job, review) {
 const actions=node('div',undefined,'application-actions');
 if(applicationInHistory(job)){
  const hasRounds = (state.interviewRounds || []).some(round => round.jobId === job.id);
  const interviewAction = hasRounds ? interviewText('View interviews','Ver entrevistas')
   : interviewText('Move to Interview','Pasar a entrevista');
  actions.append(button(applicationActivityLabel(),()=>openApplicationActivity(job)),
   button(interviewAction,()=>moveToInterview(job)));
  const label={Interview:'Interview',Offer:'Offer',Closed:'Closed'}[job.stage]||'Submitted';
  actions.append(node('span',label,'pill positive'));
  if(typeof job.submittedAt==='string'&&job.submittedAt)actions.append(node('p','Submitted '+job.submittedAt.slice(0,10),'muted'));
  return actions;
 }

 const buttons={
  listing:button(review.listing?'Revoke listing approval':'Approve listing',()=>{
   if(!review.listing&&!confirm('Approve '+job.role+' at '+job.company+' for your application queue?'))return;
   job.listingApproval=review.listing?null:listingSnapshot(job);
   save();
   renderApplications();
   document.getElementById('application-'+job.id)?.querySelector('.application-next-action')?.focus();
  }),
  documents:button('Review CV and cover letter',()=>{
   startDraft(job,false);
   selectDraft('cv');
  }),
  apply:button('Open application options',()=>openApplication(job.id)),
  source:button('Edit listing or source check',()=>edit('jobs',job))
 };
 const next=nextApplicationAction(review);
 const main=buttons[next];
 main.className='primary application-next-action';
 actions.append(main);
 const more=node('details',undefined,'application-more-actions');
 const secondary=node('div',undefined,'filters');
 for(const [key,control] of Object.entries(buttons)){
  if(key!==next&&key!=='apply')secondary.append(control);
 }
 more.append(node('summary','Other actions'),secondary);
 actions.append(more);
 return actions;
}

// Render the application queue with ready applications first and saved submissions retained.
function renderApplications() {
 const queue = $('application-queue');
 const entries = state.jobs
  .filter(job => ['Saved','Drafting'].includes(job.stage)||applicationInHistory(job))
  .map(job => ({ job, review: applicationState(job) }))
  .sort((a,b)=>Number(applicationInHistory(a.job))-Number(applicationInHistory(b.job))||
   Number(b.review.ready)-Number(a.review.ready));
 queue.replaceChildren();
 if (!entries.length) {
  queue.append(node('p', 'Save a role in Opportunities to start an application here.', 'panel muted'));
  return;
 }

 for (const { job, review } of entries) {
  const card = node('article', undefined, 'panel application-card');
  card.id = 'application-' + job.id;
  const { screen } = review;
  const tone = screen.canApply ? ' positive' : screen.risk ? ' negative' : '';
  card.append(
   node('h3', job.role),
   node('p', job.company + ' · ' + job.market, 'application-company'),
   node('p', screen.status + ' · ' + screen.fit, 'pill' + tone),
   applicationListingDetails(job, screen)
  );
  if(!applicationInHistory(job))card.append(applicationReviewSteps(review));
  card.append(applicationReviewActions(job, review));
  queue.append(card);
 }
}

// Open the approved handoff and recompute readiness before each action that uses the pack.
function openApplication(id){
 const job=state.jobs.find(r=>r.id===id);
 const current=job&&applicationState(job);
 if(!current?.ready||applicationInHistory(job))return;
 const dialog=$('apply-dialog');
 $('apply-role').textContent=job.role;
 $('apply-caption').textContent=job.company+' · '+job.market;
 const withCurrent=(action)=>()=>{
  const latest=state.jobs.find(r=>r.id===id),check=latest&&applicationState(latest);
  if(!check?.ready||!currentCandidateDraft(check.item)||applicationInHistory(latest)){dialog.close();renderApplications();notify('This application needs fresh approval.');return;}
  return action(latest,check.item);
 };
 const employer=button('Open form & copy autofill profile',withCurrent(latest=>{
  const url=employerFormURL(latest);
  // Start the clipboard write and open the tab within the same user gesture.
  const copying=copyAutofillProfile(url);
  window.open(url,'_blank','noopener,noreferrer');
  return copying;
 }));
 employer.className='primary';
 const instructions=node('p','The copied profile includes your contact details and any work and education entries you saved for autofill. On the employer tab, open Job Hunt Autofill in desktop Chrome, paste the profile, and review the matches. Attach your approved documents and submit on the employer site.','muted');
 const cv=button('Save approved CV PDF',withCurrent((_,item)=>{
  try{downloadCvPdf(item.text.cv,exportStem()+'-CV.pdf');}
  catch(e){notify(e.message);}
 }));
 const cvWord=button('Download CV in Word',withCurrent((_,item)=>download(exportStem()+'-CV.docx',formDocumentType,wordDocument(item.text.cv))));
 const letter=button('Download approved cover letter',withCurrent((_,item)=>download(exportStem()+'-Cover-Letter.docx',formDocumentType,wordDocument(item.text.letter))));
 const details=button('Copy application details',()=>$('copy-application-details').click());
 const structured=button('Copy autofill profile',withCurrent(latest=>copyAutofillProfile(employerFormURL(latest))));
 const submitted=button('Mark submitted',withCurrent(latest=>{
  if(!confirm('Record this application as submitted to '+latest.company+'?'))return;
  latest.stage='Applied';latest.submittedAt=new Date().toISOString();save();dialog.close();renderApplications();
 }));
 $('apply-actions').replaceChildren(employer,instructions,cv,cvWord,letter,details,structured,submitted);dialog.showModal();
}
// Navigate from Opportunities and focus the selected application so it is easy to find.
function goToApplication(job){
 show('applications',{focusHeading:false});
 const row=job&&document.getElementById('application-'+job.id);
 if(row){
  row.tabIndex=-1;
  row.focus();
 }else{
  $('page-title').focus();
 }
}

// Offer an explicit route to Applications after the opportunity has actually been saved.
function showPreparedOpportunity(job, cardAction){
 const status=$('opportunity-saved');
 status.textContent=job.role+' at '+job.company+' is ready to review in Applications. Nothing has been submitted.';
 status.hidden=false;
 const next=$('continue-applications');
 next.textContent='Continue in Applications';
 next.onclick=event=>{event.preventDefault();goToApplication(job);};
 if(cardAction){
  cardAction.textContent='Continue in Applications';
  cardAction.onclick=()=>goToApplication(job);
 }
 next.focus();
}
$('continue-applications').onclick=event=>{
 event.preventDefault();
 goToApplication();
};
$('find-opportunities').onclick=()=>{show('jobs');showDailyLeads();};
