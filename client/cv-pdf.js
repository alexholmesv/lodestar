'use strict';

// Use PDF standard fonts and WinAnsi for selectable English and Spanish text.
const pdfExtra = '€\u0000‚ƒ„…†‡ˆ‰Š‹Œ\u0000Ž\u0000\u0000‘’“”•–—˜™š›œ\u0000žŸ';
function pdfText(value){
 let hex='';
 for(const c of value.normalize('NFC')){
  const n=c.codePointAt(0), extra=pdfExtra.indexOf(c);
  if(n>=32&&n<=126||n>=160&&n<=255)hex+=n.toString(16).padStart(2,'0');
  else if(extra>=0&&c!=='\u0000')hex+=(128+extra).toString(16);
  else throw Error('The PDF cannot render “'+c+'”. Use a supported Latin character or download the Word version.');
 }
 return '<'+hex+'>';
}
const cvPageLimit=2;
const cvLayouts=[
 {body:11,leading:14.25,space:6,heading:11.5},
 {body:11,leading:13,space:4,heading:11.25},
 {body:10.5,leading:12,space:3,heading:11}
];
const cvOverflow=Symbol('CV page limit exceeded');
function cvPdf(text,preview){
 text=cleanDocument(cvCitizenship(text),'cv');
 for(const layout of cvLayouts){
  try{return paginateCv(text,preview,layout);}
  catch(error){if(error!==cvOverflow)throw error;}
 }
 throw Error('This CV exceeds two pages at a readable size. Shorten the draft, then preview it again.');
}
function paginateCv(text,preview,layout){
 const pages=[],visualPages=[];let ops=[],y;
 const ink='0.12 0.15 0.18',muted='0.30 0.34 0.38',accent='0.56 0.23 0.09';
 function newPage(){
  if(pages.length>=cvPageLimit)throw cvOverflow;
  ops=['0.75 0.32 0.14 rg 46 804 503 2 re f'];
  pages.push(ops);if(preview)visualPages.push([]);y=780;
 }
 function write(line,x,size,bold,color){
  if(preview)visualPages.at(-1).push({line,x,y,size,bold,color});
  ops.push('BT '+color+' rg /'+(bold?'B':'R')+' '+size+' Tf 1 0 0 1 '+x+' '+y+' Tm '+pdfText(line)+' Tj ET');
 }
 // Standard Helvetica character widths in thousandths of an em, ASCII 32–126.
 const widths=[
  278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,
  556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,
  667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,
  278,278,278,469,556,333,
  556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,
  334,260,334,584
 ];
 function width(value,size,bold){
  return [...value].reduce((total,c)=>{
   const n=c.normalize('NFD').codePointAt(0);
   return total+(widths[n-32]??(c==='—'?1000:c==='–'?556:700));
  },0)*size*(bold?1.12:1.025)/1000;
 }
 function wrap(value,size,max,bold=false){
  const lines=[];let line='';
  for(const word of value.split(/\s+/)){
   if(line&&width(line+' '+word,size,bold)>max){lines.push(line);line='';}
   if(width(word,size,bold)>max){
    let chunk='';
    for(const c of word){if(width(chunk+c,size,bold)>max){lines.push(chunk);chunk='';}chunk+=c;}
    line=chunk;
   }else line+=(line?' ':'')+word;
  }
  if(line)lines.push(line);
  return lines;
 }
 newPage();
 let first=true,header=true;
 const linesOfText=text.trim().split(/\r?\n/).map(raw=>raw.trim().replace(/[\t\u00a0]/g,' '));
 const education=/^(EDUCATION|FORMACIÓN|FORMACIÓN ACADÉMICA)$/i;
 const skills=/^(TECHNICAL SKILLS|TOOLS|SKILLS|COMPETENCIAS TÉCNICAS|HERRAMIENTAS)$/i;
 const sectionHeading=/^(PROFESSIONAL PROFILE|PROFESSIONAL EXPERIENCE|EDUCATION|TECHNICAL SKILLS|CORE EXPERTISE|TOOLS|PROFILE|EXPERIENCE|SKILLS|PERFIL PROFESIONAL|EXPERIENCIA PROFESIONAL|FORMACIÓN|FORMACIÓN ACADÉMICA|COMPETENCIAS TÉCNICAS|HERRAMIENTAS)$/i;
 function appendColumns(start){
  const split=linesOfText.findIndex((line,i)=>i>start&&skills.test(line));
  if(split<0||linesOfText.slice(start+1,split).some(line=>sectionHeading.test(line))||linesOfText.slice(split+1).some(line=>sectionHeading.test(line)))return false;
  const columns=[
   {heading:linesOfText[start],x:46,width:261,content:linesOfText.slice(start+1,split)},
   {heading:linesOfText[split],x:330,width:219,content:linesOfText.slice(split+1)}
  ];
  for(const col of columns)col.lines=col.content.filter(Boolean).flatMap(line=>wrap(line,layout.body,col.width));
  if(columns.some(col=>!col.lines.length))return false;
  const depth=(Math.max(...columns.map(col=>col.lines.length))+1)*layout.leading;
  if(y-depth-6<55){
   if(pages.length>=cvPageLimit||780-depth-6<55)return false;
   newPage();
  }
  const top=y-5;
  for(const col of columns){
   y=top;
   write(col.heading,col.x,layout.heading,true,accent);
   for(const line of col.lines){y-=layout.leading;write(line,col.x,layout.body,false,ink);}
  }
  y=top-depth;
  return true;
 }
 const roleHeading=value=>/\|/.test(value)&&/\b(?:19|20)\d{2}\b/.test(value);
 for(const [index,value] of linesOfText.entries()){
  if(education.test(value)&&appendColumns(index))break;
  if(!value){y-=layout.space;header=false;continue;}
  const section=sectionHeading.test(value);
  const role=!header&&roleHeading(value);
  const bullet=/^[-•] /.test(value),size=first?23:section||role?layout.heading:layout.body;
  const lines=wrap(bullet?value.slice(2):value,size,bullet?478:500,first||section||role);
  const leading=first?29:layout.leading;
  if(role&&pages.length<cvPageLimit){
   const entries=[];
   for(let i=index+1;i<linesOfText.length;i++){
    const next=linesOfText[i];
    if(roleHeading(next)||sectionHeading.test(next))break;
    if(next)entries.push(next);
   }
   const groupDepth=leading*(lines.length+entries.reduce((n,entry)=>{
    const item=/^[-•] /.test(entry);
    return n+wrap(item?entry.slice(2):entry,layout.body,item?478:500).length;
   },0))+layout.space;
   if(entries.length&&groupDepth<200&&y-groupDepth<55)newPage();
  }
  if(y-leading*(lines.length+(section||role?2:0))<55&&(section||role||lines.length<=3))newPage();
  if(section)y-=3;
  lines.forEach((line,i)=>{
   if(y<54)newPage();
   if(bullet&&i===0)write('•',48,9,true,accent);
   write(line,bullet?62:46,size,first||section||role,section?accent:header&&!first?muted:ink);
   y-=leading;
  });
  if(section||role)y-=Math.min(layout.space,4);
  first=false;
 }
 pages.forEach((page,i)=>{
  page.push('0.82 0.82 0.82 RG 46 42 m 549 42 l S');
  page.push('BT '+muted+' rg /R 9 Tf 1 0 0 1 512 27 Tm '+pdfText((i+1)+' / '+pages.length)+' Tj ET');
 });
 if(preview)preview(visualPages);
 const objects=['<< /Type /Catalog /Pages 2 0 R >>','', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'];
 const kids=[];
 for(const page of pages){
  const pageId=objects.length+1,stream=page.join('\n')+'\n';
  kids.push(pageId+' 0 R');
  objects.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /R 3 0 R /B 4 0 R >> >> /Contents '+(pageId+1)+' 0 R >>');
  objects.push('<< /Length '+stream.length+' >>\nstream\n'+stream+'endstream');
 }
 objects[1]='<< /Type /Pages /Count '+kids.length+' /Kids ['+kids.join(' ')+'] >>';
 let pdf='%PDF-1.4\n';const offsets=[];
 objects.forEach((object,i)=>{offsets.push(pdf.length);pdf+=(i+1)+' 0 obj\n'+object+'\nendobj\n';});
 const start=pdf.length;
 pdf+='xref\n0 '+(objects.length+1)+'\n0000000000 65535 f \n'+offsets.map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('');
 return new TextEncoder().encode(pdf+'trailer\n<< /Size '+(objects.length+1)+' /Root 1 0 R >>\nstartxref\n'+start+'\n%%EOF\n');
}
