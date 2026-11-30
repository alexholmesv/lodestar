'use strict';
function cacheWorkspace(){
 if(sessionOnly)return false;
 try{localStorage.setItem(storageKey,JSON.stringify(state));return true;}
 catch{return false;}
}
function requestSync(){
 $('sync-status').textContent=sessionOnly?'Temporary demo session':'Local browser storage';
}
$('demo-notice').hidden=!sessionOnly;
requestSync();
