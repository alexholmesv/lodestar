'use strict';

const interviewStatuses = ['Scheduled', 'Attended', 'Cancelled'];
const fictionalInterviewJobId = 'demo-interview-job';

// Provide a separate example application so visitors can also try preparing a new one.
function fictionalInterviewJob() {
 return {id: fictionalInterviewJobId, role: 'Product Operations Manager', company: 'Harbour Example Co.',
  market: 'Spain', description: 'Improve release planning and align product and engineering on priorities.',
  url: 'https://example.test/product-operations', sponsor: 'Unknown', evidence: '',
  stage: 'Interview', submittedAt: '2026-10-12'};
}

// Use fictional historical dates to keep the example consistent across visits.
function fictionalInterviewRounds() {
 return [{id:'demo-interview-intro', jobId:fictionalInterviewJobId, name:'Recruiter introduction',
  date:'2026-10-15', status:'Attended', format:'Video', note:'Discussed release planning and prioritisation.',
  followUp:''}, {id:'demo-interview-panel', jobId:fictionalInterviewJobId, name:'Product and engineering panel',
  date:'2026-10-22', status:'Scheduled', format:'Video', note:'Prepare an example of a change in priorities.',
  followUp:''}];
}

// Validate round records without requiring them in older backups.
function validInterviewRounds(rounds) {
 if (rounds === undefined) return true;
 if (!Array.isArray(rounds)) return false;
 const ids = new Set();
 const bounded = (value, length) => typeof value === 'string' && value.length <= length;
 for (const round of rounds) {
  if (!round || typeof round.id !== 'string' || !round.id || ids.has(round.id) ||
      typeof round.jobId !== 'string' || !round.jobId ||
      !bounded(round.name, 100) || !round.name.trim() || !validApplicationDate(round.date) ||
      !interviewStatuses.includes(round.status) || !bounded(round.format, 100) ||
      !bounded(round.note, 2000) || (round.followUp !== '' && !validApplicationDate(round.followUp))) return false;
  ids.add(round.id);
 }
 return true;
}

// Count only rounds attached to a current application. Keep the application milestone unique.
function interviewMilestones(workspace) {
 const jobIds = new Set(workspace.jobs.map(job => job.id));
 const reached = new Set();
 let scheduled = 0;
 let attended = 0;
 for (const round of workspace.interviewRounds || []) {
  if (!jobIds.has(round.jobId)) continue;
  reached.add(round.jobId);
  if (round.status === 'Scheduled') scheduled++;
  if (round.status === 'Attended') attended++;
 }
 return {reached, scheduled, attended};
}
