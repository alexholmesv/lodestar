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
  const hits=data.jobs.map(job=>({job,description:boardDescription(job.content)}))
   .filter(({job,description})=>matchSearchProfile(job.title,description,profile).matches);
  for(const {job:j,description} of hits){
   const location=j.location?.name||'',market=guessMarket(location,description),company=j.company_name||slug;
   const record={role:j.title,company,market,url:j.absolute_url,description,stage:'Saved',...classifySponsorship(description)};
   const row=node('div',undefined,'record'),info=node('div');
   info.append(link(j.title,j.absolute_url),node('p',[location,record.sponsor].filter(Boolean).join(' · '),'muted'));
   if(record.evidence)info.append(node('small',record.evidence,'evidence'));
   row.append(info,button('Review & save',()=>edit('jobs',record,true)));results.append(row);
  }
  status.textContent=hits.length+' potential matches across '+data.jobs.length+' public postings. Review location and visa wording before saving.';
 }catch(error){status.textContent='Could not read this board. Check its slug or add the vacancy manually.';}finally{submit.disabled=false;}
};
