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
