'use strict';

// Validate optional saved answers when restoring older or newer workspace snapshots.
function validCvAnswers(records){
 if(records===undefined)return true;
 return Array.isArray(records)&&
  records.every(row=>row&&[['id',100],['question',220],['answer',700]].every(([key,limit])=>
   typeof row[key]==='string'&&row[key].trim()&&row[key].length<=limit))&&
  new Set(records.map(row=>row.id)).size===records.length;
}
