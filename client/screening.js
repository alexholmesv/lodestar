'use strict';

// Classify only explicit evidence in the listing. Ambiguous wording needs review.
function classifySponsorship(description){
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

function screenPosting(job){
 const text=job.description||'';
 const {titleMatch,keywords,hasKeywords,matches}=matchSearchProfile(job.role,text);
 const reasons=[];
 if(keywords.length)reasons.push('Matching search keywords: '+keywords.join(', ')+'.');
 if(!titleMatch)reasons.push('Title differs from your saved target titles.');
 else if(hasKeywords&&!matches)reasons.push('None of your saved search keywords appear in this listing.');
 const risk=/\b(?:pay (?:a|an|the) (?:fee|deposit)|advance fee|send (?:us )?your bank details|buy (?:your|the) equipment|get paid in crypto|unpaid training fee)\b/i.test(text);
 const closed=['Closed or removed','Company or listing details conflict'].includes(job.sourceCheck);
 const verified=['Matched on employer or authorised recruiter site','Verified official application form'].includes(job.sourceCheck)&&!!formURL(job.officialUrl)&&!!job.sourceNote?.trim();
 if(risk)reasons.push('The text mentions a payment or banking request. Verify independently before sharing information.');
 if(closed)reasons.push('The listing was recorded as closed or inconsistent.');
 if(!verified&&!closed)reasons.push('Find the job or application form on the employer or authorised recruiter site and record what matches.');
 if(verified)reasons.push(job.sourceNote);
  const eligible=meetsWorkAuthorisation(job);
 if(job.market==='Location unverified')reasons.push('Confirm the hiring country before applying.');
 else if(!eligible)reasons.push('This vacancy needs explicit visa or work-permit sponsorship with source evidence.');
 return {
  risk:risk||closed,
  status:risk||closed?'Hold for verification':verified?'Official route checked':'Source unverified',
  canApply:verified&&!risk&&!closed&&eligible,
  fit:matches?'Matches search profile':titleMatch||keywords.length?'Partial search match':'Outside search profile',
  reasons
 };
}
function applicationProfile(url){
 if(customPreview){
  const {name,email,phone,city,linkedin,history}=candidateProfile();
  const fields={fullName:name,email,phone,city,linkedin:formURL(linkedin)};
  return {version:1,targetOrigin:new URL(url).origin,fields:Object.fromEntries(Object.entries(fields).filter(([,value])=>value)),
   ...(history && validProfileHistory(history) ? {history} : {})};
 }
 return {version:1,targetOrigin:new URL(url).origin,fields:{
  firstName:'Jamie',lastName:'Morgan',fullName:'Jamie Morgan',email:'jamie@example.com',
  phone:'+1 202 555 0147',city:'Barcelona',linkedin:'https://example.com/jamie'
 }};
}
async function copyAutofillProfile(url){
 if(!requireCandidateProfile())return;
 if(!formURL(url)){notify('A valid HTTPS application URL is required.');return;}
 try{await navigator.clipboard.writeText(JSON.stringify(applicationProfile(url),null,2));notify('Autofill profile copied. Paste it into the Chrome helper.');}
 catch{notify('Clipboard unavailable in this browser.');}
}
const boards=[
 ['EURES · Europe','https://eures.europa.eu/index_en'],
 ['InfoJobs · Spain','https://www.infojobs.net/ofertas-trabajo/espana'],
 ['Find a job · UK','https://www.gov.uk/find-a-job'],
 ['TokyoDev · Japan','https://www.tokyodev.com/jobs'],
 ['Get on Board · Chile','https://www.getonbrd.cl/']
];
for(const [name,url] of boards)$('regional-boards').append(link(name,url));
const intake=$('screen-intake');
options(intake.elements.market,markets);
intake.onsubmit=e=>{
 e.preventDefault();
 const data=Object.fromEntries(new FormData(intake));
 if(!formURL(data.url)){notify('Enter an HTTPS posting URL.');return;}
 const status=classifySponsorship(data.description);
 edit('jobs',{...data,...status,stage:'Saved',sourceCheck:'Unverified'},true);
};
