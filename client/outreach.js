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
 const letter=signedEmail(spanish
  ? 'Hola,\n\nMi nombre es Jamie Morgan. Me gustaría presentar mi perfil para oportunidades como '+data.role+' en '+data.company+'.\n\nEn Example Studio coordiné lanzamientos de software con un equipo de ingeniería distribuido. Mantuve actualizada la hoja de ruta, hice seguimiento de las dependencias y trasladé los cambios de prioridades a las áreas implicadas.\n\nAdjunto mi CV. Quedo a disposición para comentar cómo podría contribuir al equipo.\n\nUn saludo,\nJamie Morgan'
  : 'Hello,\n\nI’m writing about '+data.role+' opportunities at '+data.company+'.\n\nAt Example Studio, I coordinated software releases with a distributed engineering team. I kept the roadmap current, tracked dependencies and helped stakeholders understand how shifts in priorities would affect delivery.\n\nI’ve attached my CV and would welcome a chance to discuss how I could contribute.\n\nBest regards,\nJamie Morgan');
 return {subject,email,letter};
}
function generate(data){
 const {email,letter}=buildOutreach(data);
 const variant=state.variants.find(v=>v.id===data.variant)||state.variants[0];
 return {email,letter,cv:cvCitizenship(cleanDocument(variant.body,'cv'),data.market)};
}
