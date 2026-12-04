'use strict';
const get=id=>document.getElementById(id);
let preview;
function fail(error){get('status').textContent=error.message;get('fill').disabled=true;}
get('profile').oninput=()=>{preview=null;get('matches').replaceChildren();get('fill').disabled=true;};
async function run(tab,mode,data,selected){
 const [result]=await chrome.scripting.executeScript({target:{tabId:tab.id},func:matchApplicationFields,args:[mode,data.targetOrigin,data.fields,selected||[],data.history]});
 if(!Array.isArray(result?.result))throw Error('This page could not be inspected. Check the address and try again.');
 return result.result;
}
get('review').onclick=async()=>{
 try{
  get('fill').disabled=true;get('matches').replaceChildren();preview=null;
  const data=JSON.parse(get('profile').value);
  if(data.version!==1||!data.fields||typeof data.fields!=='object')throw Error('Paste the autofill profile from Lodestar.');
  const [tab]=await chrome.tabs.query({active:true,currentWindow:true});
  if(!tab?.url||new URL(tab.url).protocol!=='https:'||new URL(tab.url).origin!==data.targetOrigin)throw Error('Open the exact application website first.');
  const matches=await run(tab,'review',data);
  for(const choice of matches){
   const label=document.createElement('label'),box=document.createElement('input');
   box.type='checkbox';box.value=choice.key;label.append(box,document.createTextNode(' '+choice.label+' — '+choice.value));get('matches').append(label);
  }
  preview={tab,data};
  get('status').textContent=matches.length?'Review the suggested answers and select the fields to fill.':'No supported empty fields found. For work and education, add one form section per saved entry in the same order, then check again.';
  get('fill').disabled=!matches.length;
 }catch(error){fail(error);}
};
get('fill').onclick=async()=>{
 try{
  const keys=[...get('matches').querySelectorAll(':checked')].map(box=>box.value);
  if(!keys.length){get('status').textContent='Select at least one field.';return;}
  const matches=await run(preview.tab,'fill',preview.data,keys);
  get('status').textContent=matches.length+' fields filled. Review the form and attach your approved files.';
  get('fill').disabled=true;
 }catch(error){fail(error);}
};
