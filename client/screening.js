'use strict';
function screenPosting(job){
 const text=(job.description||'').toLowerCase(),title=(job.role||'').toLowerCase();
 const relevant=/\b(project|programme?|delivery|implementa(?:tion|ción)|proyectos?)\b/i.test(title);
 const signals=[[/software|saas|api|integraci|integration/,'software delivery or integrations'],[/robot|automatiza|automation|machine vision/,'robotics or automation'],[/agile|scrum|devops|pmo|stakeholder|riesgo/,'delivery coordination'],[/japan|japon|japanese/,'Japanese-language or market experience']];
 const matches=signals.filter(([pattern])=>pattern.test(text)).map(([,label])=>label);
 const reasons=[];
 if(matches.length)reasons.push('Profile overlap: '+matches.join(', ')+'.');
 if(!relevant)reasons.push('Title needs a closer fit check for technical project delivery.');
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
  fit:relevant&&matches.length>=2?'Strong profile overlap':relevant||matches.length?'Possible fit':'Review fit',
  reasons
 };
}
function applicationProfile(url){
 return {version:1,targetOrigin:new URL(url).origin,fields:{
  firstName:'Jamie',lastName:'Morgan',fullName:'Jamie Morgan',email:'jamie@example.com',
  phone:'+1 202 555 0147',city:'Barcelona',linkedin:'https://example.com/jamie'
 }};
}
async function copyAutofillProfile(url){
 if(!formURL(url)){notify('A valid HTTPS application URL is required.');return;}
 try{await navigator.clipboard.writeText(JSON.stringify(applicationProfile(url),null,2));notify('Autofill profile copied. Paste it into the Chrome helper.');}
 catch{notify('Clipboard unavailable in this browser.');}
}
$('search-links').append(link('Search LinkedIn jobs','https://www.linkedin.com/jobs/search/?keywords=Technical%20Project%20Manager'));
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
 const status=classify(data.description);
 edit('jobs',{...data,...status,stage:'Saved',sourceCheck:'Unverified'},true);
};
