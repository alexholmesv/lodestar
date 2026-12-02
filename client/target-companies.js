'use strict';

const companyPreferences = ['Priority', 'Watch', 'Exclude'];

// Match by normalised company name and market so a preference does not cross markets.
function companyKey(name, market) {
 return JSON.stringify([name.normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase(), market]);
}

function buildCompanyPreferences(companies) {
 return new Map(companies.map(company=>[companyKey(company.name,company.market),company.preference]));
}

function companyPreference(job, preferences) {
 return preferences.get(companyKey(job.company,job.market)) || '';
}

function prioritiseCompanyJobs(jobs, companies, discovery = false) {
 const preferences = buildCompanyPreferences(companies);
 return jobs
  .filter(job=>!discovery || companyPreference(job,preferences)!=='Exclude')
  .sort((a,b)=>Number(companyPreference(b,preferences)==='Priority')-Number(companyPreference(a,preferences)==='Priority'));
}

// Accept a board slug or an official Greenhouse board URL. All requests use the fixed API host.
function greenhouseBoardSlug(value = '') {
 const slugPattern = /^[a-z0-9_-]+$/i;
 if(slugPattern.test(value.trim()))return value.trim().toLowerCase();
 try {
  const url = new URL(value);
  if(url.protocol!=='https:' || url.username || url.password || url.port)return '';
  const parts = url.pathname.split('/').filter(Boolean);
  if(url.hostname==='boards-api.greenhouse.io'){
   if(parts[0]!=='v1'||parts[1]!=='boards')return '';
   return slugPattern.test(parts[2]||'')?parts[2].toLowerCase():'';
  }
  if(['boards.greenhouse.io','job-boards.greenhouse.io'].includes(url.hostname)){
   return slugPattern.test(parts[0]||'')?parts[0].toLowerCase():'';
  }
 }catch{}
 return '';
}

function companyBoardSlug(company) {
 return greenhouseBoardSlug(company.board || company.careers);
}
