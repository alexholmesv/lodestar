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
$('scan-form').onsubmit=async e=>{
 e.preventDefault();const form=e.currentTarget,submit=form.querySelector('button'),status=$('scan-status'),results=$('scan-results');let slug=form.elements.board.value.trim();
 try{const url=new URL(slug);if(!['boards.greenhouse.io','job-boards.greenhouse.io','boards-api.greenhouse.io'].includes(url.hostname))throw Error();slug=url.pathname.split('/').filter(Boolean).at(url.hostname==='boards-api.greenhouse.io'?2:0)||'';}catch{if(!/^[a-z0-9_-]+$/i.test(slug)){status.textContent='Enter a Greenhouse board slug or a public Greenhouse board URL.';return;}}
 if(!/^[a-z0-9_-]+$/i.test(slug)){status.textContent='This URL does not contain a board slug.';return;}
 submit.disabled=true;results.replaceChildren();status.textContent='Scanning public postings…';
 try{
  const response=await fetch('https://boards-api.greenhouse.io/v1/boards/'+encodeURIComponent(slug)+'/jobs?content=true',{signal:AbortSignal.timeout(15000)});
  if(!response.ok)throw Error('HTTP '+response.status);
  const data=await response.json();
  const profile=getSearchProfile();
  const matching=[];
  for(const posting of data.jobs){
   const description=boardDescription(posting.content);
   if(!matchSearchProfile(posting.title,description,profile).matches)continue;
   const location=posting.location?.name||'';
   matching.push({role:posting.title,company:posting.company_name||slug,
    market:guessMarket(location,description),url:posting.absolute_url,description,stage:'Saved',location,
    ...classifySponsorship(description)});
  }
  const hits=prioritiseCompanyJobs(matching,state.companies,true);
  for(const {location,...record} of hits){
   const row=node('div',undefined,'record'),info=node('div');
   info.append(link(record.role,record.url),node('p',[location,record.sponsor].filter(Boolean).join(' · '),'muted'));
   if(record.evidence)info.append(node('small',record.evidence,'evidence'));
   row.append(info,button('Review & save',()=>edit('jobs',record,true)));results.append(row);
  }
  status.textContent=hits.length+' potential matches across '+data.jobs.length+' public postings. Review location and visa wording before saving.';
 }catch(error){status.textContent='Could not read this board. Check its slug or add the vacancy manually.';}finally{submit.disabled=false;}
};
