'use strict';
function matchApplicationFields(mode,origin,profile,selected=[]){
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
 const normalize=value=>value.replace(/([a-z])([A-Z])/g,'$1 $2').toLowerCase().replace(/[^\p{L}]+/gu,' ').trim();
 const inputs=[...document.querySelectorAll('input')];
 const candidates=[];
 for(const [index,input] of inputs.entries()){
  if(input.disabled||input.readOnly||input.value.trim()||!input.getClientRects().length||getComputedStyle(input).visibility!=='visible'||!['text','email','tel','url'].includes(input.type))continue;
  const label=[...input.labels||[]].map(v=>v.textContent.trim()).join(' ')||input.getAttribute('aria-label')||'';
  const hints=[label,input.name,input.id].map(normalize);
  const auto=input.autocomplete.split(/\s+/).at(-1);
  const kind=autocomplete[auto]||matcher.find(([,regex])=>hints.some(h=>regex.test(h)))?.[0];
  if(!kind||typeof profile[kind]!=='string'||!profile[kind].length)continue;
  const key=JSON.stringify([index,kind,input.name,input.id,label]);
  if(mode==='fill'&&selected.includes(key)){
   Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input,profile[kind]);
   input.dispatchEvent(new Event('input',{bubbles:true}));
   input.dispatchEvent(new Event('change',{bubbles:true}));
  }
  if(mode==='review'||selected.includes(key))candidates.push({key,label:label||input.name||kind,value:profile[kind]});
 }
 return candidates;
}
