'use strict';

const writingLanguages = {
 ar:'Arabic', zh:'Chinese', nl:'Dutch', en:'English', fr:'French', de:'German',
 hi:'Hindi', it:'Italian', ja:'Japanese', ko:'Korean', pl:'Polish',
 pt:'Portuguese', es:'Spanish', sv:'Swedish', tr:'Turkish', uk:'Ukrainian'
};

// Keep the stored language name independent of the dropdown's display language.
function writingLanguagePicker(select,custom,label,defaultLabel){
 const other='__other__';
 const refresh=()=>{
  const visible=select.value===other;
  custom.hidden=!visible;
  custom.disabled=!visible;
  custom.required=visible;
 };
 select.onchange=()=>{
  refresh();
  if(!custom.hidden)custom.focus();
 };
 return {
  // Relabel options for onboarding without changing a selection or custom name.
  localize(locale,defaultText=defaultLabel,customLabel=label){
   const selected=select.value||'';
   const names=new Intl.DisplayNames(locale,{type:'language'});
   const options=Object.entries(writingLanguages).map(([code,name])=>[names.of(code),name]);
   options.sort(([left],[right])=>left.localeCompare(right,locale));
   const otherLabel=locale==='es'?'Otro idioma':'Other language';
   custom.setAttribute('aria-label',customLabel+' · '+otherLabel);
   custom.placeholder=otherLabel;
   select.replaceChildren(new Option(defaultText,''),...options.map(([text,name])=>new Option(text,name)),
    new Option(otherLabel,other));
   select.value=selected;
   refresh();
  },
  // Existing workspaces store names, including languages outside these presets.
  set(value=''){
   const name=String(value).trim();
   const preset=Object.values(writingLanguages).find(item=>item.toLowerCase()===name.toLowerCase());
   custom.value=name&&!preset?name:'';
   select.value=preset||(name?other:'');
   refresh();
  },
  read(){
   return select.value===other?(custom.value.trim().slice(0,60)||null):select.value;
  }
 };
}
