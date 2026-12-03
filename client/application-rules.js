'use strict';

function employerFormURL(job) {
 return formURL(job.officialUrl) || formURL(job.url);
}

// The field order is part of the persisted approval format. Keep it stable
// so unchanged listings saved by earlier versions remain approved.
function listingSnapshot(job) {
 return JSON.stringify([
  job.role, job.company, job.market, job.url, job.description, job.sponsor,
  job.evidence, job.sourceCheck, job.officialUrl, job.sourceNote
 ]);
}

// A listing and its documents are reviewed independently. Recompute the
// status from current data before exposing any action that uses the pack.
function reviewApplication(job, item, screen) {
 const listing = job.listingApproval === listingSnapshot(job);
 const cv = Boolean(item && isApproved(item, 'cv'));
 const letter = Boolean(item && isApproved(item, 'letter'));
 const ready = Boolean(
  listing && screen.canApply && item?.portal === job.url &&
  cv && letter && employerFormURL(job)
 );
 return { item, listing, cv, letter, ready, screen };
}
