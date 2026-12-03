'use strict';

function boardDescription(html){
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
let currentBoardScan = 0;

async function checkCompanyBoard(company, button) {
 const feed=companyCareersFeed(company);
 if(!feed)return;
 show('jobs');
 await scanCareersFeed(feed,button,company);
}

function scanGreenhouseBoard(slug,submit,company) {
 return scanCareersFeed({provider:'greenhouse',slug},submit,company);
}

async function readCareersFeed(feed,company,profile=getSearchProfile()) {
 const {provider,slug}=feed;
 const isAshby=provider==='ashby';
 const endpoint=isAshby?'https://api.ashbyhq.com/posting-api/job-board/'+encodeURIComponent(slug):
  'https://boards-api.greenhouse.io/v1/boards/'+encodeURIComponent(slug)+'/jobs?content=true';
  const response=await fetch(endpoint,{signal:AbortSignal.timeout(15000)});
  if(!response.ok)throw Error('HTTP '+response.status);
  const data=await response.json();
  if(!Array.isArray(data.jobs))throw Error('Unexpected board response');
  const matching=[];
  for(const posting of data.jobs){
   if(typeof posting?.title!=='string'||(isAshby&&posting.isListed!==true))continue;
   const listingURL=formURL(isAshby?posting.jobUrl:posting.absolute_url);
   if(!listingURL)continue;
   const description=isAshby&&typeof posting.descriptionPlain==='string'?posting.descriptionPlain:
    boardDescription(isAshby?posting.descriptionHtml:posting.content);
   if(!matchSearchProfile(posting.title,description,profile).matches)continue;
   const location=(isAshby?posting.location:posting.location?.name)||'';
   matching.push({role:posting.title,company:company?.name||posting.company_name||slug,
    market:guessMarket([location,posting.address?.postalAddress?.addressCountry].filter(Boolean).join(' '),isAshby?'':description),
    url:listingURL,officialUrl:isAshby?formURL(posting.applyUrl):'',description,stage:'Saved',location,
    ...classifySponsorship(description)});
  }
 return {matching,total:data.jobs.length};
}

async function scanCareersFeed(feed,submit,company) {
 const feedKey=careersFeedKey(feed);
 const status=$('scan-status'),results=$('scan-results');
 $('opportunity-scan-results').hidden=false;
 if(submit.disabled)return;
 const scan=++currentBoardScan;
 submit.disabled=true;
 results.replaceChildren();
 status.textContent=company?'Checking '+company.name+' careers…':'Scanning public postings…';
 try{
  const {matching,total}=await readCareersFeed(feed,company);
  if(scan!==currentBoardScan)return;
  const hits=prioritiseCompanyJobs(matching,state.companies,true);
  for(const {location,...record} of hits){
   const row=node('div',undefined,'record'),info=node('div');
   info.append(link(record.role,record.url),node('p',[location,record.sponsor].filter(Boolean).join(' · '),'muted'));
   if(record.evidence)info.append(node('small',record.evidence,'evidence'));
   const known=state.jobs.find(job=>job.url===record.url);
   const action=button(known?'Continue in Applications':'Prepare application',()=>{
    if(known)goToApplication(known);
    else edit('jobs',record,true,saved=>showPreparedOpportunity(saved,action));
   });
   row.append(info,action);
   results.append(row);
  }
  const current=company&&state.companies.find(entry=>entry.id===company.id);
  if(current&&careersFeedKey(companyCareersFeed(current))===feedKey){
   current.boardCheck={slug:feedKey,checkedAt:new Date().toISOString()};
   save();
  }
  status.textContent=hits.length+' potential matches across '+total+' public postings. Review location and visa wording before saving.';
 }catch(error){
  if(scan===currentBoardScan)status.textContent='Could not read this board. Your previous successful check is unchanged.';
 }finally{
  submit.disabled=false;
 }
}

$('scan-form').onsubmit=e=>{
 e.preventDefault();
 const form=e.currentTarget,slug=greenhouseBoardSlug(form.elements.board.value);
 if(!slug){$('opportunity-scan-results').hidden=false;$('scan-status').textContent='Enter a Greenhouse board slug or a public Greenhouse board URL.';return;}
 return scanGreenhouseBoard(slug,form.querySelector('button'));
};
