'use strict';
const docKinds=['email','letter','cv'];
function approvalValue(item,kind){
 return JSON.stringify([item.to||item.portal||'',item.subject,item.text[kind]]);
}
function isApproved(item,kind){return item.reviews?.[kind]===approvalValue(item,kind);}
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
 const boundary='jobhunt-'+crypto.randomUUID(),lines=[];
 if(unsent)lines.push('X-Unsent: 1');
 lines.push('To: '+item.to,'Subject: =?UTF-8?B?'+bytes64(utf8(item.subject))+'?=','MIME-Version: 1.0','Content-Type: multipart/mixed; boundary="'+boundary+'"','');
 function part(headers,bytes){lines.push('--'+boundary,...headers,'Content-Transfer-Encoding: base64','',...bytes64(bytes).match(/.{1,76}/g),'');}
 part(['Content-Type: text/plain; charset=UTF-8'],utf8(item.text.email));
 for(const [kind,name] of [['cv','CV'],['letter','Cover-Letter']])part(['Content-Type: application/vnd.openxmlformats-officedocument.wordprocessingml.document','Content-Disposition: attachment; filename="Jamie-Morgan-'+name+'.docx"'],wordDocument(item.text[kind]));
 return [...lines,'--'+boundary+'--',''].join('\r\n');
}
