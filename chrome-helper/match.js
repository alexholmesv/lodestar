'use strict';
// Runs in the active tab. Every selected match must still exist at fill time.
function matchApplicationFields(mode,origin,profile,selected=[],history={}){
 if(location.origin!==origin)throw Error('This profile is for a different website.');
 const matcher=[
  ['firstName',/^(?:given name|first name|firstname|nombre)$/],
  ['lastName',/^(?:family name|last name|lastname|surname|apellidos?)$/],
  ['fullName',/^(?:full name|fullname|your name|nombre completo)$/],
  ['email',/^(?:email|e mail|email address|correo(?: electrónico)?)$/],
  ['phone',/^(?:phone|phone number|telephone|mobile number|teléfono|número de teléfono)$/],
  ['city',/^(?:city|ciudad)$/],
  ['linkedin',/^(?:linkedin|linked in|linkedin url|linkedin profile(?: url)?|perfil de linkedin)$/]
 ];
 const autocomplete={ 'given-name':'firstName','family-name':'lastName',name:'fullName',email:'email',tel:'phone','address-level2':'city' };
 const historyLegends={
  work:/^(?:work experience|employment(?: history)?|work history|job|experiencia (?:laboral|profesional)|empleo)(?:\s*#?\d+)?$/i,
  education:/^(?:education(?: history| entry)?|academic history|formación(?: académica)?|educación|estudios)(?:\s*#?\d+)?$/i
 };
 const dates={start:/^(?:start date|date started|from|fecha de inicio)$/,end:/^(?:end date|date ended|to|fecha de fin)$/};
 const historyLabels={
  work:{title:/^(?:job title|position|cargo|puesto)$/,employer:/^(?:employer|company(?: name)?|empresa|empleador)$/,
   description:/^(?:description|role description|responsibilities|descripción|funciones)$/,...dates},
  education:{institution:/^(?:school|university|institution|universidad|institución|centro educativo)$/,
   qualification:/^(?:degree|qualification|titulación|título)$/,field:/^(?:field of study|major|especialidad|área de estudio)$/,...dates}
 };
 const normalize=value=>value.replace(/([a-z])([A-Z])/g,'$1 $2').toLowerCase().replace(/[^\p{L}]+/gu,' ').trim();
 const fieldLabel=input=>[...input.labels||[]].map(v=>v.textContent.trim()).join(' ')||input.getAttribute('aria-label')||'';
 const available=input=>!input.disabled&&!input.readOnly&&input.getClientRects().length&&getComputedStyle(input).visibility==='visible';
 const inputs=[...document.querySelectorAll('input')];
 const candidates=[];
 const pending=[];

 // Preview only empty controls; hold writes until all matches have been resolved.
 function offer(input,key,label,value){
  if(input.value.trim()||!available(input)||typeof value!=='string'||!value.trim())return;
  if(mode==='review'||selected.includes(key)){
   candidates.push({key,label,value});
   pending.push({input,value});
  }
 }

 for(const [index,input] of inputs.entries()){
  const legend=input.closest?.('fieldset')?.querySelector(':scope > legend')?.textContent.trim()||'';
  if(Object.values(historyLegends).some(pattern=>pattern.test(legend)))continue;
  if(!['text','email','tel','url'].includes(input.type))continue;
  const label=fieldLabel(input);
  const hints=[label,input.name,input.id].map(normalize);
  const auto=input.autocomplete.split(/\s+/).at(-1);
  const kind=autocomplete[auto]||matcher.find(([,regex])=>hints.some(h=>regex.test(h)))?.[0];
  if(!kind||typeof profile[kind]!=='string'||!profile[kind].length)continue;
  offer(input,JSON.stringify([index,kind,input.name,input.id,label]),label||input.name||kind,profile[kind]);
 }

 // Pair visible, explicitly labelled rows with same-kind records in profile order.
 // A missing row or a conflicting prefilled field makes the pairing ambiguous.
 const groups=Array.isArray(history?.work)||Array.isArray(history?.education)
  ? [...document.querySelectorAll('fieldset')].filter(row=>row.getClientRects().length) : [];
 for(const [kind,legendPattern] of Object.entries(historyLegends)){
  const records=history[kind];
  if(!Array.isArray(records)||!records.length)continue;
  const rows=groups.filter(row=>legendPattern.test(row.querySelector(':scope > legend')?.textContent.trim()||''));
  if(rows.length!==records.length)continue;
  for(const [rowIndex,row] of rows.entries()){
   const record=records[rowIndex];
   if(!record||typeof record!=='object')continue;
   const matches=[...row.querySelectorAll('input, textarea')].flatMap((input,index)=>{
    if(input.closest('fieldset')!==row||!available(input)||!['text','textarea','date','month'].includes(input.type))return [];
    const label=fieldLabel(input);
    const key=Object.keys(historyLabels[kind]).find(field=>historyLabels[kind][field].test(normalize(label)));
    const value=historyValue(record[key],input.type,key);
    return key&&value?[{input,index,key,label,value}]:[];
   });
   if(matches.some(({input,value})=>input.value.trim()&&input.value.trim().toLowerCase()!==value.trim().toLowerCase()))continue;
   const caption=kind==='work'?[record.title,record.employer]:[record.qualification,record.institution];
   const section=caption.filter(value=>typeof value==='string'&&value.trim()).join(' · ');
   if(!section)continue;
   for(const {input,index,key,label,value} of matches){
    if(matches.filter(match=>match.key===key).length!==1)continue;
    offer(input,JSON.stringify([kind,rowIndex,index,key,input.name,input.id,label,value,section]),
     row.querySelector(':scope > legend').textContent.trim()+' '+(rowIndex+1)+' · '+section+' · '+label,value);
   }
  }
 }

 if(mode==='fill'){
  return candidates.filter(({value},index)=>{
   const {input}=pending[index];
   if(!input.isConnected||!available(input)||input.value.trim())return false;
   const prototype=input.type==='textarea'?HTMLTextAreaElement.prototype:HTMLInputElement.prototype;
   Object.getOwnPropertyDescriptor(prototype,'value').set.call(input,value);
   if(input.value!==value)return false;
   input.dispatchEvent(new Event('input',{bubbles:true}));
   input.dispatchEvent(new Event('change',{bubbles:true}));
   return true;
  });
 }
 return candidates;

 // Match only the precision accepted by native date controls.
 function historyValue(value,type,key){
  if(typeof value!=='string')return '';
  if(type==='text'||type==='textarea')return value;
  if(key!=='start'&&key!=='end')return '';
  if(type==='month'&&/^\d{4}-\d{2}(?:-\d{2})?$/.test(value))return value.slice(0,7);
  return type==='date'&&/^\d{4}-\d{2}-\d{2}$/.test(value)?value:'';
 }
}
