'use strict';

const sampleSearchProfile={
 role:'Technical Project Manager',
 titles:'IT Project Manager, Technical Delivery Manager, Technical Program Manager, Technical Programme Manager',
 keywords:'',
 location:''
};
const searchForm=$('search-profile');

function getSearchProfile(){
 const stored=state.searchProfile;
 if(!stored||typeof stored.role!=='string'||!stored.role.trim())return sampleSearchProfile;
 return Object.fromEntries(Object.keys(sampleSearchProfile).map(key=>[
  key,typeof stored[key]==='string'?stored[key].trim():''
 ]));
}

function searchTerms(value){
 const distinct=new Map();
 for(const term of value.split(',').map(term=>term.trim()).filter(Boolean)){
  const key=term.toLowerCase();
  if(!distinct.has(key))distinct.set(key,term);
 }
 return [...distinct.values()];
}

function includesSearchTerm(text,term){
 const literal=term.replace(/[.*+?^${}()|[\]\\]/g,'\\$&').replace(/\s+/g,'\\s+');
 return new RegExp('(?:^|[^\\p{L}\\p{N}])'+literal+'(?=$|[^\\p{L}\\p{N}])','iu').test(text);
}

function matchSearchProfile(title='',description='',profile=getSearchProfile()){
 const titles=[profile.role,...searchTerms(profile.titles)];
 const keywords=searchTerms(profile.keywords);
 const titleMatch=titles.some(term=>includesSearchTerm(title,term));
 const matchingKeywords=keywords.filter(term=>includesSearchTerm(title+' '+description,term));
 return {titleMatch,keywords:matchingKeywords,hasKeywords:keywords.length>0,
  matches:titleMatch&&(!keywords.length||matchingKeywords.length>0)};
}

function renderSearchProfile(){
 const profile=getSearchProfile();
 for(const [key,value] of Object.entries(profile))searchForm.elements[key].value=value;
 const phrase=value=>'"'+value.replaceAll('"','')+'"';
 const group=terms=>terms.length===1?phrase(terms[0]):'('+terms.map(phrase).join(' OR ')+')';
 const keywords=searchTerms(profile.keywords);
 const titleQuery=group([profile.role,...searchTerms(profile.titles)]);
 const keywordQuery=keywords.length?group(keywords):'';
 const linkedIn=new URL('https://www.linkedin.com/jobs/search/');
 linkedIn.searchParams.set('keywords',[titleQuery,keywordQuery].filter(Boolean).join(' AND '));
 if(profile.location)linkedIn.searchParams.set('location',profile.location);
 const web=new URL('https://www.google.com/search');
 web.searchParams.set('q',[titleQuery,keywordQuery,profile.location,'jobs'].filter(Boolean).join(' '));
 $('search-links').replaceChildren(link('Search LinkedIn jobs',linkedIn.href),link('Search the web for jobs',web.href));
 $('scan-results').replaceChildren();
 $('scan-status').textContent='';
}

searchForm.onsubmit=event=>{
 event.preventDefault();
 const profile=Object.fromEntries([...new FormData(searchForm)].map(([key,value])=>[key,value.trim()]));
 if(!profile.role){$('search-profile-status').textContent='Enter a target role.';return;}
 state.searchProfile=profile;
 const kept=save();
 renderSearchProfile();
 if(!$('applications').hidden)renderApplications();
 $('search-profile-status').textContent=sessionOnly?'Search profile applied for this session.':kept?'Search profile saved.':'Search profile applied. Browser storage is unavailable.';
};
renderSearchProfile();
