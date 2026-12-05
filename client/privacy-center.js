'use strict';

// Render the edition's notice on demand and restore focus to the control that opened it.
const privacyCenterDialog=$('privacy-center-dialog');
let privacyCenterTrigger;

// Use the same dialog for the global access point and contextual data controls.
function openPrivacyCenter(trigger,topic) {
 const copy=workspacePrivacyCopy();
 privacyCenterTrigger=trigger;
 $('privacy-center-title').textContent=copy.title;
 $('privacy-center-intro').textContent=copy.intro;
 $('privacy-center-close').textContent=copy.close;
 let selected;
 $('privacy-center-sections').replaceChildren(...copy.sections.map(([key,title,description])=>{
  const section=node('section',undefined,'privacy-center-section');
  const heading=node('h3',title);
  heading.tabIndex=-1;
  if(key===topic)selected=heading;
  section.append(heading,node('p',description));
  return section;
 }));
 privacyCenterDialog.showModal();
 if(selected)selected.focus();
}

// Use event delegation so dynamically rendered controls can open their relevant topic.
document.addEventListener('click',event=>{
 const trigger=event.target.closest?.('[data-privacy-topic]');
 if(trigger)openPrivacyCenter(trigger,trigger.dataset.privacyTopic);
});

// Preserve keyboard position when leaving either entry point.
privacyCenterDialog.addEventListener('close',()=>{
 if(privacyCenterTrigger?.isConnected)privacyCenterTrigger.focus();
});

// Localize short disclosures in the same language as the modal.
for(const note of document.querySelectorAll('[data-privacy-es]')){
 if(document.documentElement.lang==='es'||(typeof previewSetup!=='undefined'&&previewSetup?.profile.locale==='es')){
  note.textContent=note.dataset.privacyEs;
 }
}

// Match the contextual control to the setup language in static or regenerated panels.
function labelPrivacyControl(control) {
 const copy=workspacePrivacyCopy();
 control.textContent=control.dataset.privacyTopic==='overview'?copy.title:copy.details;
}

for(const control of document.querySelectorAll('[data-privacy-topic]'))labelPrivacyControl(control);
