'use strict';

// Own the CV preview dialog and exports. packs.js supplies the selected pack;
// cv-pdf.js and mail-format.js supply the document bytes.
const cvDialog=$('cv-preview-dialog');
let previewPdfBytes;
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
   ctx.font=(bold?'bold ':'')+size+'px Helvetica, Arial, sans-serif';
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
 if(!pack||!currentCandidateDraft(pack))return;
 try{
  let pages;
  previewPdfBytes=cvPdf(pack.text.cv,layout=>{pages=layout;});
  $('cv-preview-count').textContent=pages.length+' of '+cvPageLimit+' pages';
  try{renderCvPages(pages);}
  catch{$('cv-preview-pages').replaceChildren(node('p','This browser could not display the preview. Download the PDF to open it.'));}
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
 catch(e){notify(e.message);}
};
// Reuse the preview bytes so the downloaded file matches what the user inspected.
$('download-cv-pdf').onclick=()=>{
 if(previewPdfBytes&&currentCandidateDraft(pack))download(exportStem()+'-CV.pdf','application/pdf',previewPdfBytes);
};
// Release the rendered pages and PDF bytes after the user closes the dialog.
cvDialog.addEventListener('close',()=>{previewPdfBytes=null;$('cv-preview-pages').replaceChildren();});
