'use strict';

// Synchronize with the packaged launcher's database. Static and hosted builds
// keep the existing browser storage path. All requests go to this app's origin.
const localDiskRoute='/api/local-workspace/'+(customPreview?'custom':'sample');
const pendingDiskKey=localWorkspaceKey+':pending-sqlite';
let diskRevision=0;
let diskPending=null;
let diskWriting=false;
let diskConflict=false;
const diskHeaders={'X-Lodestar-Workspace':'1'};
const diskWriterId=uid();
let diskRecoveryOwner=null;

// Ignore obsolete or damaged recovery records.
function readPendingDiskWrite(){
 try{
  const entry=JSON.parse(localStorage.getItem(pendingDiskKey));
  return Number.isSafeInteger(entry?.revision)&&entry.revision>=0&&isDiskWorkspace(entry.workspace)?entry:null;
 }catch{return null;}
}

// Retain edits until SQLite confirms them, including across a browser restart.
function cachePendingDiskWrite(){
 try{
  const stored=readPendingDiskWrite();
  if(stored&&stored.owner!==diskWriterId&&stored.owner!==diskRecoveryOwner)return false;
  if(diskPending)localStorage.setItem(pendingDiskKey,JSON.stringify({
   owner:diskWriterId,revision:diskRevision,workspace:diskPending
  }));
  else localStorage.removeItem(pendingDiskKey);
  diskRecoveryOwner=diskWriterId;
  return true;
 }catch{return false;}
}

// Keep save state in the workspace header across normal view redraws.
function databaseStatus(message){
 workspaceStorageMessage=message;
 renderWorkspaceStatus();
}

// Replace the current records and refresh controls that hold references to them.
function installDiskWorkspace(workspace){
 state=workspace;
 state.companies||=[];
 resetPack();
 render();
 renderSearchProfile();
 renderPriorityResults();
 $('auto-refresh-priority').checked=Boolean(state.autoRefreshPriority);
 if(customPreview)renderCandidateProfile();
 if(!$('interviews').hidden)renderInterviewStudio();
}

// Capture the exact edit before later UI changes mutate the workspace.
function queueDiskWorkspace(workspace){
 diskPending=JSON.parse(JSON.stringify(workspace));
 const kept=cachePendingDiskWrite();
 if(!diskConflict){
  databaseStatus(kept?'Saving to local database…':'Saving to local database · keep this tab open');
  flushDiskWorkspace();
 }
 return kept;
}

// Leave the current editor state intact and expose an explicit recovery action.
function reportDiskConflict(){
 diskConflict=true;
 $('reload-disk-workspace').hidden=false;
 databaseStatus('A newer copy is on disk. Export this workspace before loading the disk copy.');
}

// Use the latest confirmed revision and distinguish a lost race from a failed write.
async function sendDiskWorkspace(workspace){
 const response=await fetch(localDiskRoute,{
  method:'POST',
  headers:{...diskHeaders,'Content-Type':'application/json'},
  body:JSON.stringify({revision:diskRevision,workspace}),
  signal:AbortSignal.timeout(7000)
 });
 if(response.status===409){
  reportDiskConflict();
  return false;
 }
 if(!response.ok)throw Error('Local database write failed');
 const saved=await response.json();
 if(saved?.revision!==diskRevision+1)throw Error('Invalid database revision');
 diskRevision=saved.revision;
 return true;
}

// Serialize writes so each request uses the revision acknowledged by the last one.
async function flushDiskWorkspace(){
 if(diskWriting||diskConflict)return;
 diskWriting=true;
 try{
  while(diskPending){
   const sending=diskPending;
   if(!await sendDiskWorkspace(sending))return;
   if(diskPending===sending)diskPending=null;
   cachePendingDiskWrite();
  }
  databaseStatus('Saved to local database');
 }catch{
  const kept=cachePendingDiskWrite();
  databaseStatus(kept?'Database unavailable · edits kept in this browser':
   'Database unavailable · export a backup before closing');
 }finally{diskWriting=false;}
}

// A restore replaces visible data only after SQLite acknowledges the candidate.
async function restoreDiskWorkspace(candidate){
 if(diskWriting||diskPending||diskConflict)return false;
 diskWriting=true;
 const main=$('workspace-main');
 main.inert=true;
 try{
  if(!await sendDiskWorkspace(candidate))return false;
  databaseStatus('Saved to local database');
  return true;
 }catch{return false;}
 finally{diskWriting=false;main.inert=false;}
}

// Check core record collections before replacing an active workspace.
function isDiskWorkspace(workspace){
 return ['recruiters','jobs','variants','packs'].every(key=>Array.isArray(workspace?.[key]));
}

// A static local server returns 404 and continues using browser storage.
async function readDiskWorkspace(){
 const response=await fetch(localDiskRoute,{headers:diskHeaders,cache:'no-store',signal:AbortSignal.timeout(2500)});
 if(response.status===404)return null;
 if(!response.ok)throw Error('Local database unavailable');
 const data=await response.json();
 if(!Number.isSafeInteger(data?.revision)||data.revision<0||
  (data.revision===0?data.workspace!==null:!isDiskWorkspace(data.workspace))){
  throw Error('Invalid workspace response');
 }
 return data;
}

// Migrate only into an empty database. A pending edit from a newer window
// remains recoverable and never replaces an existing unrelated revision.
async function connectLocalWorkspace(){
 const main=$('workspace-main');
 main.inert=true;
 const pending=readPendingDiskWrite();
 diskRecoveryOwner=pending?.owner??null;
 try{
  const disk=await readDiskWorkspace();
  if(!disk)return;
  diskRevision=disk.revision;
  workspaceDiskWriter=queueDiskWorkspace;
  if(pending&&JSON.stringify(pending.workspace)!==JSON.stringify(disk.workspace)){
   diskRevision=pending.revision;
   diskPending=pending.workspace;
   installDiskWorkspace(diskPending);
   if(pending.revision!==disk.revision)reportDiskConflict();
   else flushDiskWorkspace();
  }else if(disk.workspace){
   cachePendingDiskWrite();
   installDiskWorkspace(disk.workspace);
   databaseStatus('Saved to local database');
  }else if(readWorkspace()){
   queueDiskWorkspace(state);
  }else databaseStatus('Local database ready');
 }catch{
  if(pending){
   installDiskWorkspace(pending.workspace);
   databaseStatus('Database unavailable · showing edits kept in this browser');
  }else databaseStatus('Local browser storage · database unavailable');
 }finally{main.inert=false;}
}

// Restore the current disk revision only after the user chooses to discard visible edits.
$('reload-disk-workspace').onclick=async()=>{
 if(!confirm('Replace the edits shown here with the latest saved disk copy? Export a backup first if you need these edits.'))return;
 try{
  const disk=await readDiskWorkspace();
  if(!disk?.workspace)throw Error('No workspace on disk');
  diskRevision=disk.revision;
  diskPending=null;
  diskConflict=false;
  cachePendingDiskWrite();
  installDiskWorkspace(disk.workspace);
  $('reload-disk-workspace').hidden=true;
  databaseStatus('Saved to local database');
 }catch{databaseStatus('Could not load the disk copy. Your current edits are still open.');}
};

if(!hostedDemo&&typeof fetch==='function')connectLocalWorkspace();
