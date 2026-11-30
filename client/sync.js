'use strict';
function cacheWorkspace(){
 try{
  if(hostedDemo){
   // Refreshes and edits share the original deadline. An expired tab cannot renew its data.
   const now=Date.now();
   demoExpiresAt??=now+demoCacheLifetime;
   if(demoExpiresAt<=now)return false;
   localStorage.setItem(demoCacheKey,JSON.stringify({expiresAt:demoExpiresAt,workspace:state}));
  }else{
   localStorage.setItem(storageKey,JSON.stringify(state));
  }
  return true;
 }catch{return false;}
}
function requestSync(){
 $('sync-status').textContent=hostedDemo?'Temporary browser cache':'Local browser storage';
}
$('demo-notice').hidden=!hostedDemo;
requestSync();
