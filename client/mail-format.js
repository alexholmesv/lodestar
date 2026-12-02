'use strict';
const docKinds=['email','letter','cv'];
function approvalValue(item,kind){
 return JSON.stringify([item.to||item.portal||'',item.subject,item.text[kind]]);
}
function isApproved(item,kind){return item.reviews?.[kind]===approvalValue(item,kind);}
function cvCitizenship(text,market){
 if(customPreview)return text;
 const lines=text.replace(/\r\n?/g,'\n').trimStart().split('\n');
 if(!lines[0])return text;
 const spanish=/^\s*(?:perfil profesional|experiencia profesional|formación académica)\s*:?\s*$/im.test(text);
 const eu=['Spain','Netherlands','Other Europe'].includes(market);
 const english='EU citizen (EU passport)', localized='Ciudadanía de la UE (pasaporte de la UE)';
 const citizenship=spanish?localized:english;
 const detail=eu?(spanish?' | Autorización para trabajar en la UE':' | Authorised to work in the EU'):'';
 const current=lines.findIndex(line=>line.startsWith(english)||line.startsWith(localized));
 if(current>=0){
  if(market===undefined)return text;
  lines[current]=citizenship+detail;
 }else{
  const headerEnd=lines.findIndex((line,index)=>index>0&&(!line.trim()||headingIndex(line)>=0));
  lines.splice(headerEnd<0?1:headerEnd,0,citizenship+detail);
 }
 return lines.join('\n');
}
const documentHeadings=[
 /^(professional profile|professional summary|career profile|profile|perfil profesional|resumen profesional)$/i,
 /^(professional experience|experience|experiencia profesional)$/i,
 /^(education|formación|formación académica)$/i,
 /^(technical skills|skills|tools|competencias técnicas|herramientas)$/i,
 /^core expertise$/i
];
function headingIndex(line){
 return documentHeadings.findIndex(pattern=>pattern.test(line.trim().replace(/^[#*]+\s*|\s*[:*]+$/g,'').replace(/\s+/g,' ')));
}
function paragraphKey(text){
 return text.normalize('NFKC').trim().replace(/\s+/g,' ').replace(/[–—]/g,'-').toLowerCase();
}
function cleanDocument(text,kind,legacySummary=''){
 const blocks=text.replace(/\r\n?/g,'\n').split(/\n[ \t]*\n/);
 const seen=new Set();
 let cleaned=false;
 if(kind==='cv'){
  const parts=text.replace(/\r\n?/g,'\n').split('\n');
  const profiles=[];
  for(let i=0;i<parts.length;i++){
   if(headingIndex(parts[i])!==0)continue;
   let end=i+1;
   while(end<parts.length&&headingIndex(parts[end])<0&&!/^[A-Z][A-Z &/-]+ \| /.test(parts[end]))end++;
   profiles.push({start:i,end,body:parts.slice(i+1,end).join('\n').trim()});
   i=end-1;
  }
  if(profiles.length){
   const sentences=new Set();
   const paragraphs=[];
   const legacyKey=paragraphKey(legacySummary);
   const omitLegacy=profiles.length>1&&legacyKey&&profiles.some(profile=>
    paragraphKey(profile.body).includes('technical project manager with 10+ years coordinating software delivery'));
   let changed=profiles.length>1;
   for(const profile of profiles){
    for(const paragraph of profile.body.split(/\n[ \t]*\n/)){
     if(!paragraph.trim())continue;
     if(omitLegacy&&paragraphKey(paragraph)===legacyKey){changed=true;continue;}
     const pieces=paragraph.split(/(?<=[.!?])\s+(?=[A-ZÁÉÍÓÚÜÑ])/);
     const unique=pieces.filter(piece=>{
      const key=paragraphKey(piece);
      if(key.length<30)return true;
      if(sentences.has(key))return false;
      sentences.add(key);
      return true;
     });
     if(unique.length!==pieces.length)changed=true;
     if(unique.length)paragraphs.push(unique.length===pieces.length?paragraph:unique.join(' '));
    }
   }
   if(changed){
    for(const {start,end} of profiles.slice(1).reverse())parts.splice(start,end-start);
    const {start,end}=profiles[0];
    parts.splice(start,end-start,'PROFESSIONAL PROFILE',...paragraphs.join('\n\n').split('\n'),'');
    return parts.join('\n').trimEnd();
   }
  }
 }
 const unique=blocks.filter(block=>{
  const key=paragraphKey(block);
  if(key.length<50)return true;
  if(seen.has(key)){cleaned=true;return false;}
  seen.add(key);
  return true;
 });
 return cleaned?unique.join('\n\n'):text;
}
function documentIssue(text,kind){
 const label=kind==='cv'?'CV':'cover letter';
 if(cleanDocument(text,kind)!==text)return 'The '+label+' contains repeated content. Review the draft and remove the duplication.';
 if(kind==='cv'){
  const seen=new Set();
  for(const line of text.split('\n')){
   const index=headingIndex(line);
   if(index<0)continue;
   if(seen.has(index))return 'The CV repeats the section “'+line.trim()+'”. Combine the sections before approving.';
   seen.add(index);
  }
 }
 if(/\[(?:name|nombre|company|empresa|role|puesto)\]|\b(undefined|\[object Object\])\b/i.test(text))return 'The '+label+' contains an unresolved placeholder.';
 return '';
}
const utf8=value=>new TextEncoder().encode(value);
function zipParts(files){
 const local=[],central=[];let offset=0;
 function header(size,fields){
  const bytes=new Uint8Array(size),view=new DataView(bytes.buffer);
  for(const [position,width,value] of fields)view[width===4?'setUint32':'setUint16'](position,value,true);
  return bytes;
 }
 for(const [name,value] of Object.entries(files)){
  const filename=utf8(name),data=utf8(value);let crc=-1;
  for(const b of data){crc^=b;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}
  crc=(crc^-1)>>>0;
  local.push(header(30,[[0,4,0x04034b50],[4,2,20],[12,2,33],[14,4,crc],[18,4,data.length],[22,4,data.length],[26,2,filename.length]]),filename,data);
  central.push(header(46,[[0,4,0x02014b50],[4,2,20],[6,2,20],[14,2,33],[16,4,crc],[20,4,data.length],[24,4,data.length],[28,2,filename.length],[42,4,offset]]),filename);
  offset+=30+filename.length+data.length;
 }
 const size=central.reduce((sum,b)=>sum+b.length,0),count=Object.keys(files).length;
 const end=header(22,[[0,4,0x06054b50],[8,2,count],[10,2,count],[12,4,size],[16,4,offset]]);
 const result=new Uint8Array(offset+size+22);let cursor=0;
 for(const bytes of [...local,...central,end]){result.set(bytes,cursor);cursor+=bytes.length;}return result;
}
function wordDocument(text){
 const escapeXml=s=>s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
 const paragraphs=text.replaceAll('\r','').split('\n').map(line=>'<w:p><w:r><w:t xml:space="preserve">'+escapeXml(line)+'</w:t></w:r></w:p>').join('');
 return zipParts({
 '[Content_Types].xml':'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
 '_rels/.rels':'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
 'word/document.xml':'<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>'+paragraphs+'<w:sectPr><w:pgMar w:top="1000" w:bottom="1000" w:left="1200" w:right="1200"/></w:sectPr></w:body></w:document>'});
}
function bytes64(bytes){let s='';for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(s);}
function reviewedMessage(item,unsent=false){
 for(const kind of ['letter','cv']){
  const issue=documentIssue(item.text[kind],kind);
  if(issue)throw new Error(issue);
 }
 if(cvCitizenship(item.text.cv,item.data?.market)!==item.text.cv)throw new Error('Reopen and approve the CV with the EU citizenship line before sending.');
 const boundary='jobhunt-'+crypto.randomUUID(),lines=[];
 if(unsent)lines.push('X-Unsent: 1');
 lines.push('To: '+item.to,'Subject: =?UTF-8?B?'+bytes64(utf8(item.subject))+'?=','MIME-Version: 1.0','Content-Type: multipart/mixed; boundary="'+boundary+'"','');
 function part(headers,bytes){lines.push('--'+boundary,...headers,'Content-Transfer-Encoding: base64','',...bytes64(bytes).match(/.{1,76}/g),'');}
 part(['Content-Type: text/plain; charset=UTF-8'],utf8(item.text.email));
 part(['Content-Type: application/pdf','Content-Disposition: attachment; filename="'+exportStem()+'-CV.pdf"'],cvPdf(item.text.cv));
 part(['Content-Type: application/vnd.openxmlformats-officedocument.wordprocessingml.document','Content-Disposition: attachment; filename="'+exportStem()+'-Cover-Letter.docx"'],wordDocument(item.text.letter));
 return [...lines,'--'+boundary+'--',''].join('\r\n');
}
