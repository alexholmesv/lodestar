'use strict';

// Own the CV preview dialog and exports. packs.js supplies the selected pack;
// cv-pdf.js and mail-format.js supply the document bytes.
const cvDialog=$('cv-preview-dialog');
let previewPdfBytes, unicodeCvPages;
const cvFont='Helvetica, Arial, sans-serif';

// Measure browser glyphs when the built-in PDF font cannot encode the draft.
function layoutUnicodeCv(text){
 const ctx=node('canvas').getContext('2d');
 let pages;
 cvPdf(text,layout=>{pages=layout;},(line,size,bold)=>{
  ctx.font=(bold?'bold ':'')+size+'px '+cvFont;
  return ctx.measureText(line).width*1.04;
 });
 return pages;
}

// Print selectable text in a blank frame so workspace content stays off the PDF.
function printUnicodeCv(pages,title){
 const frame=node('iframe');
 frame.title='Printable CV';
 frame.style.cssText='position:fixed;width:0;height:0;border:0';
 document.body.append(frame);
 const printDoc=frame.contentDocument;
 printDoc.title=title;
 const style=printDoc.createElement('style');
 style.textContent='@page{size:A4;margin:0}body{margin:0}.cv-page{position:relative;width:210mm;height:296.8mm;break-after:page;overflow:hidden}.cv-page:last-child{break-after:auto}.cv-line{position:absolute;white-space:pre;line-height:1;font-family:'+cvFont+'}';
 printDoc.head.append(style);
 for(const lines of pages){
  const page=printDoc.createElement('section');
  page.className='cv-page';
  for(const {line,x,y,size,bold,color} of lines){
   const text=printDoc.createElement('div');
   text.className='cv-line';
   text.textContent=line;
   text.style.cssText='left:'+x+'pt;top:'+(842-y-size*0.83)+'pt;font-size:'+size+'pt;color:rgb('+color.split(' ').map(n=>Math.round(Number(n)*255)).join(',')+');font-weight:'+(bold?700:400);
   page.append(text);
  }
  printDoc.body.append(page);
 }
 const printWindow=frame.contentWindow;
 printWindow.addEventListener('afterprint',()=>frame.remove(),{once:true});
 try{printWindow.print();}
 catch(error){frame.remove();throw error;}
}
// Use the browser for scripts outside the built-in PDF font's text encoding.
function downloadCvPdf(text,filename){
 try{download(filename,'application/pdf',cvPdf(text));}
 catch(error){
  if(!(error instanceof CvPdfEncodingError))throw error;
  printUnicodeCv(layoutUnicodeCv(text),filename.replace(/\.pdf$/i,''));
 }
}

// Both export paths enforce the same page limit before a CV can be approved.
function validateCvPdf(text){
 try{cvPdf(text);}
 catch(error){
  if(!(error instanceof CvPdfEncodingError))throw error;
  layoutUnicodeCv(text);
 }
}
// Paint the same page layout used for the PDF so the preview works on mobile.
function renderCvPages(pages){
 const scale=2;
 const canvases=pages.map((lines,index)=>{
  const page=node('canvas');
  page.width=595*scale;page.height=842*scale;
  page.setAttribute('role','img');
  page.setAttribute('aria-label','CV page '+(index+1)+' of '+pages.length);
  const ctx=page.getContext('2d');
  ctx.scale(scale,scale);
  ctx.fillStyle='#fff';ctx.fillRect(0,0,595,842);
  ctx.fillStyle='#bf5224';ctx.fillRect(46,36,503,2);
  for(const {line,x,y,size,bold,color} of lines){
   ctx.font=(bold?'bold ':'')+size+'px '+cvFont;
   ctx.fillStyle='rgb('+color.split(' ').map(n=>Math.round(Number(n)*255)).join(',')+')';
   ctx.fillText(line,x,842-y);
  }
  ctx.fillStyle='#d1d1d1';ctx.fillRect(46,800,503,1);
  ctx.font='9px Helvetica, Arial, sans-serif';ctx.fillStyle='#4d5761';
  ctx.fillText((index+1)+' / '+pages.length,512,815);
  return page;
 });
 $('cv-preview-pages').replaceChildren(...canvases);
}
// Generate a fresh PDF from the selected draft and retain it until the dialog closes.
function openCvPreview(){
 if(!pack)return;
 try{
  let pages;
  previewPdfBytes=null;
  unicodeCvPages=null;
  try{previewPdfBytes=cvPdf(pack.text.cv,layout=>{pages=layout;});}
  catch(error){
   if(!(error instanceof CvPdfEncodingError))throw error;
   pages=unicodeCvPages=layoutUnicodeCv(pack.text.cv);
  }
  $('download-cv-pdf').hidden=Boolean(unicodeCvPages);
  $('print-cv-pdf').hidden=!unicodeCvPages;
  $('cv-preview-count').textContent=pages.length+' of '+cvPageLimit+' pages'+(unicodeCvPages?'. Choose Save as PDF in the print dialog. Use A4 and turn off headers and footers.':'.');
  try{renderCvPages(pages);}
  catch{$('cv-preview-pages').replaceChildren(node('p','This browser could not display the preview. Open the exported PDF to check the layout.'));}
  cvDialog.showModal();
 }catch(e){notify(e.message);}
}
$('preview-cv').onclick=openCvPreview;
// Export Word directly so candidates can use scripts that the PDF font cannot render.
$('download-cv-word').onclick=()=>{
 if(!pack||!currentCandidateDraft(pack))return;
 download(exportStem()+'-CV.docx','application/vnd.openxmlformats-officedocument.wordprocessingml.document',wordDocument(pack.text.cv));
};
// Generate from the current draft when the user downloads without opening the preview.
$('download-cv-current').onclick=()=>{
 if(!pack||!currentCandidateDraft(pack))return;
 try{download(exportStem()+'-CV.pdf','application/pdf',cvPdf(pack.text.cv));}
 catch(e){if(e instanceof CvPdfEncodingError)openCvPreview();else notify(e.message);}
};
// Reuse the preview bytes so the downloaded file matches what the user inspected.
$('download-cv-pdf').onclick=()=>{
 if(previewPdfBytes&&currentCandidateDraft(pack))download(exportStem()+'-CV.pdf','application/pdf',previewPdfBytes);
};
$('print-cv-pdf').onclick=()=>{
 if(!unicodeCvPages||!pack||!currentCandidateDraft(pack))return;
 try{printUnicodeCv(unicodeCvPages,'CV');}
 catch(error){notify(error.message);}
};
// Release the rendered pages and PDF bytes after the user closes the dialog.
cvDialog.addEventListener('close',()=>{previewPdfBytes=null;unicodeCvPages=null;$('cv-preview-pages').replaceChildren();});
