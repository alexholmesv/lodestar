'use strict';
const formDocumentType='application/vnd.openxmlformats-officedocument.wordprocessingml.document';
function employerFormURL(job){
 return formURL(job.officialUrl)||formURL(job.url);
}
function listingSnapshot(job){
 return JSON.stringify([job.role,job.company,job.market,job.url,job.description,job.sponsor,job.evidence,job.sourceCheck,job.officialUrl,job.sourceNote]);
}
function applicationState(job){
 const item=state.packs.find(p=>p.record==='job:'+job.id);
 const listing=job.listingApproval===listingSnapshot(job);
 const ready=Boolean(listing&&screenPosting(job).canApply&&item?.portal===job.url&&isApproved(item,'cv')&&isApproved(item,'letter')&&employerFormURL(job));
 return {item,listing,ready};
}
function renderApplications(){
 const target=$('application-queue');
 const records=state.jobs.filter(job=>['Saved','Drafting','Applied'].includes(job.stage));
 const ranked=records.map(job=>({job,...applicationState(job)})).sort((a,b)=>Number(b.ready&&b.job.stage!=='Applied')-Number(a.ready&&a.job.stage!=='Applied'));
 target.replaceChildren();
 if(!ranked.length){target.append(node('p','Save an opportunity to add it to this queue.','muted'));return;}
 for(const {job,listing,ready,item} of ranked){
  const row=node('article',undefined,'panel');row.id='application-'+job.id;
  row.append(node('h2',job.role),node('p',job.company+' · '+job.market));
  const body=node('details');body.append(node('summary','Read listing and sponsorship details'));
  body.append(node('p',job.description||'Open the original posting for the requirements.'),node('p',[job.sponsor,job.evidence,job.sourceCheck,job.officialUrl,job.sourceNote].filter(Boolean).join(' · ')));
  if(formURL(job.url))body.append(link('Original posting',job.url));
  const screen=screenPosting(job);
  const check=node('p',screen.status+' · '+screen.fit,'pill '+(screen.canApply?'positive':screen.risk?'negative':''));
  const notes=node('ul');for(const reason of screen.reasons)notes.append(node('li',reason));
  row.append(body,check,notes);
  const status=node('p',[listing?'Listing approved':'Listing needs review',item&&isApproved(item,'cv')?'CV approved':'CV needs review',item&&isApproved(item,'letter')?'Cover letter approved':'Cover letter needs review'].join(' · '),'muted');
  const actions=node('div',undefined,'filters');
  if(job.stage==='Applied'){actions.append(node('span','Applied','pill'));}
  else{
   const approval=button(listing?'Revoke listing approval':'Approve listing',()=>{
    if(!listing&&!confirm('Approve '+job.role+' at '+job.company+' for your application queue?'))return;
    job.listingApproval=listing?null:listingSnapshot(job);save();renderApplications();
   });
   const apply=button('Apply',()=>openApplication(job.id));apply.className='primary';apply.disabled=!ready;
   actions.append(button('Edit source check',()=>edit('jobs',job)),approval,button('Review CV and cover letter',()=>{startDraft(job,false);selectDraft('cv');}),apply);
  }
  row.append(status,actions);target.append(row);
 }
}
function openApplication(id){
 const job=state.jobs.find(r=>r.id===id);
 const current=job&&applicationState(job);
 if(!current?.ready||job.stage==='Applied')return;
 const dialog=$('apply-dialog');
 $('apply-role').textContent=job.role;
 $('apply-caption').textContent=job.company+' · '+job.market;
 const withCurrent=(action)=>()=>{
  const latest=state.jobs.find(r=>r.id===id),check=latest&&applicationState(latest);
  if(!check?.ready||!currentCandidateDraft(check.item)||latest.stage==='Applied'){dialog.close();renderApplications();notify('This application needs fresh approval.');return;}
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
 const instructions=node('p','On the employer tab, open Job Hunt Autofill in desktop Chrome, paste the profile, and review the fields. Attach your approved documents and submit on the employer site.','muted');
 const cv=button('Download approved CV PDF',withCurrent((_,item)=>{
  try{download(exportStem()+'-CV.pdf','application/pdf',cvPdf(item.text.cv));}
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
function goToApplication(job){
 show('applications');
 const row=job&&document.getElementById('application-'+job.id);
 if(row){
  row.tabIndex=-1;
  row.focus();
 }else{
  $('page-title').tabIndex=-1;
  $('page-title').focus();
 }
}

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
