'use strict';
function cacheWorkspace(){
 try{localStorage.setItem(storageKey,JSON.stringify(state));return true;}
 catch{return false;}
}
function requestSync(){$('sync-status').textContent='Local demo storage';}
