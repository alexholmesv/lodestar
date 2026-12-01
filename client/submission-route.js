'use strict';
function formURL(value){
 try{const url=new URL(value);if(url.protocol==='https:'&&!url.username&&!url.password)return url.href;}catch{}
 return '';
}

// A form needs an approved CV and letter. Email also needs its own approved message.
function packFormRoute(item){
 return item?.data?.audience==='recruiter'&&!item.to?.trim()?formURL(item.portal):'';
}
function packDocumentKinds(item){
 return packFormRoute(item)?['letter','cv']:docKinds;
}
function packRouteApproved(item){
 return packDocumentKinds(item).every(kind=>isApproved(item,kind));
}
