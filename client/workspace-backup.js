'use strict';

const workspaceBackupVersion = 1;

function backupJSON(workspace, mode) {
 return JSON.stringify({...workspace, workspaceMode: mode, backupVersion: workspaceBackupVersion}, null, 2);
}

function backupObject(value) {
 return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function backupTextFields(value, fields) {
 return backupObject(value) && fields.every(field => typeof value[field] === 'string');
}

function validateBackupRecords(records, validRecord) {
 if(!Array.isArray(records))throw Error('The backup is missing a record list.');
 const ids = new Set();
 for(const record of records){
  if(!backupObject(record) || typeof record.id !== 'string' || !record.id.trim() || ids.has(record.id) || !validRecord(record)){
   throw Error('The backup contains an invalid or duplicate record.');
  }
  ids.add(record.id);
 }
}

// The private hosted edition originally exported an unversioned snapshot.
function isPrivateWorkspaceBackup(data) {
 return data.workspaceMode === undefined && data.backupVersion === undefined &&
  data.directoryUpdated === true && data.namedDirectoryUpdated === true;
}

// Parse and validate a detached workspace before the caller can replace existing data.
function parseWorkspaceBackup(text, mode, schemas, {allowPrivate = false} = {}) {
 const data = JSON.parse(text);
 if(!backupObject(data) || (data.backupVersion !== undefined && data.backupVersion !== workspaceBackupVersion)){
  throw Error('This backup version is unsupported.');
 }
 const privateBackup = isPrivateWorkspaceBackup(data);
 if(privateBackup ? !allowPrivate || mode !== 'custom' : (data.workspaceMode ?? 'sample') !== mode){
  throw Error('Choose a backup from the same workspace mode.');
 }
 // Older hosted exports can contain browser-only mailbox links and reply checks.
 if(privateBackup){
  delete data.outlookLinks;
  if(Array.isArray(data.recruiterReplies)){
   data.recruiterReplies = data.recruiterReplies.filter(event =>
    !/^(?:gmail|outlook)-[a-f0-9]{64}$/.test(event?.id || ''));
  }
 }
 // Backups before Target Companies have no company list.
 if(schemas.companies&&data.companies===undefined)data.companies=[];
 for(const [kind, fields] of Object.entries(schemas)){
  validateBackupRecords(data[kind], record => fields.every(([key,,type,required]) => {
   const value = record[key];
   if(value === undefined && !required)return true;
   return typeof value === 'string' && (!required || value.trim()) && (!Array.isArray(type) || type.includes(value));
  }));
 }
 if(mode === 'sample' && !data.variants.length)throw Error('The backup is missing its CV variant.');

 if(!validInterviewRounds(data.interviewRounds))throw Error('The backup contains invalid interview rounds.');
 if(!validApplicationEvents(data.applicationEvents))throw Error('The backup contains invalid application activity.');
 if(!validCvAnswers(data.cvAnswers))throw Error('The backup contains invalid saved CV answers.');
 if(data.packs === undefined)data.packs = [];
 validateBackupRecords(data.packs, item =>
  backupTextFields(item.data, ['role','company']) &&
  ['company','recruiter'].includes(item.data.audience) &&
  backupTextFields(item.text, ['email','letter','cv']) &&
  ['record','subject','to','portal','sentId'].every(field => item[field] === undefined || typeof item[field] === 'string') &&
  (item.profileRevision === undefined || Number.isSafeInteger(item.profileRevision) && item.profileRevision >= 0)
 );
 if(data.candidateProfile !== undefined && !backupTextFields(data.candidateProfile,['name','email','background'])){
  throw Error('The backup contains an invalid candidate profile.');
 }
 if(data.candidateProfile && ['phone','city','linkedin'].some(field => data.candidateProfile[field] !== undefined && typeof data.candidateProfile[field] !== 'string')){
  throw Error('The backup contains invalid contact details.');
 }
 if(data.candidateProfile && ['skills','languages','certifications'].some(field => data.candidateProfile[field] !== undefined && typeof data.candidateProfile[field] !== 'string')){
  throw Error('The backup contains invalid skills, languages or certifications.');
 }
 if(data.candidateProfile?.history !== undefined && !validProfileHistory(data.candidateProfile.history)){
  throw Error('The backup contains invalid work or education history.');
 }
 if(data.candidateRevision !== undefined && (!Number.isSafeInteger(data.candidateRevision) || data.candidateRevision < 0)){
  throw Error('The backup contains an invalid candidate profile revision.');
 }
 if(data.searchProfile !== undefined && !backupTextFields(data.searchProfile,['role'])){
  throw Error('The backup contains an invalid search profile.');
 }

 // Refresh opt-in belongs to this browser. Cached feed results can be rebuilt.
 delete data.autoRefreshPriority;
 for(const company of schemas.companies?data.companies:[]){delete company.priorityFeed;delete company.boardCheck;}

 // Imported approval flags are untrusted. Keep drafts and tracking history for review.
 for(const item of data.packs){item.reviews = {}; item.approved = null;}
 for(const job of data.jobs)delete job.listingApproval;
 delete data.backupVersion;
 delete data.workspaceMode;
 return data;
}

// Persist first so quota errors and expired demo storage leave the current workspace intact.
function restoreWorkspaceBackup(candidate, persist, replace) {
 if(!persist(candidate))return false;
 replace(candidate);
 return true;
}
