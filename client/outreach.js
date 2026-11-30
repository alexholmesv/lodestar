'use strict';
function signedEmail(body){
 const signature='jamie@example.com';
 return body.trimEnd().endsWith(signature)?body.trimEnd():body.trimEnd()+'\n'+signature;
}
function buildOutreach(data){
 const spanish=data.lang==='es';
 const subject=data.role+' | Jamie Morgan';
 const email=signedEmail(spanish
  ? 'Hola,\n\nMe interesa el puesto de '+data.role+' en '+data.company+'. Adjunto mi CV.\n\nUn saludo,\nJamie Morgan'
  : 'Hello,\n\nI’m interested in '+data.role+' opportunities at '+data.company+'. I’ve attached my CV.\n\nBest regards,\nJamie Morgan');
 return {subject,email,letter:email};
}
function generate(data){
 const {email,letter}=buildOutreach(data);
 const variant=state.variants.find(v=>v.id===data.variant)||state.variants[0];
 return {email,letter,cv:variant.body};
}
