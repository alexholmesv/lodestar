'use strict';
function showDailyLeads(){
 $('discovery-status').textContent='Scheduled discovery runs in the private deployment. Use the public board scanner or add a posting below.';
}
document.querySelector('[data-tab="jobs"]').addEventListener('click',showDailyLeads);
$('copy-application-details').onclick=async()=>{
 const details='Jamie Morgan\nBarcelona, Spain\n+1 202 555 0147\njamie@example.com\nhttps://example.com/jamie\nTechnical Project Manager\nEnglish C2 · Spanish C2 · Japanese JLPT N2';
 try{await navigator.clipboard.writeText(details);notify('Application details copied.');}
 catch{notify('Clipboard unavailable in this browser.');}
};
