'use strict';
async function showDailyLeads(){
 try{
  const response=await fetch('/api/discovery');
  if(!response.ok)throw Error();
  const {leads}=await response.json();
  $('discovery-status').textContent=leads.length?leads.length+' leads to review':'No leads found yet.';
  $('daily-leads').replaceChildren(...leads.map(lead=>{
   const card=node('div',undefined,'record'),detail=node('div');
   detail.append(link(lead.title,lead.url),node('p',[lead.company,lead.market].join(' · ')),node('p',lead.note,'muted'));
   card.append(detail,button('Review & save',()=>{
    if(lead.kind==='job')edit('jobs',{role:lead.title,company:lead.company,market:lead.market,url:lead.url,sponsor:'Unknown',description:lead.note},true);
    else edit('recruiters',{contact:lead.title,company:lead.company,market:lead.market,url:lead.url,email:lead.email,notes:lead.note},true);
   }));
   return card;
  }));
 }catch{$('discovery-status').textContent='Daily discovery is temporarily unavailable.';}
}
document.querySelector('[data-tab="jobs"]').addEventListener('click',showDailyLeads);
$('copy-application-details').onclick=async()=>{
 const details='Jamie Morgan\nBarcelona, Spain\n+1 202 555 0147\njamie@example.com\nhttps://example.com/jamie\nTechnical Project Manager\nEnglish C2 · Spanish C2 · Japanese JLPT N2';
 try{await navigator.clipboard.writeText(details);notify('Application details copied.');}
 catch{notify('Clipboard unavailable in this browser.');}
};
