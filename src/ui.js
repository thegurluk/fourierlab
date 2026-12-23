"use strict";
const $=id=>document.getElementById(id);
const fields=['amp','u','v','blur','sigma'];
const keys=['input','low','notch'];
const names={input:'Input',low:'Gaussian low-pass',notch:'Gaussian notch',ref:'Reference'};
let image=Fourier.sample(),name='Resolution chart',sim=true,pair=null,frame,scores;
let selection='known',lastX=.7,lastY=.32,request=0;
const value=id=>Number($(id).value);
function paint(canvas,data,w,h){
  canvas.width=w; canvas.height=h;
  const ctx=canvas.getContext('2d'),img=ctx.createImageData(w,h);
  for(let i=0;i<data.length;i++){
    img.data.fill(data[i],4*i,4*i+3);img.data[4*i+3]=255;
  }
  ctx.putImageData(img,0,0);
  return ctx;
}
function detail(){
  const {w,h}=image;
  const cw=Math.min(72,w),ch=Math.min(32,h);
  const x=Math.max(0,Math.min(w-cw,Math.round(lastX*w-cw/2)));
  const y=Math.max(0,Math.min(h-ch,Math.round(lastY*h-ch/2)));
  keys.forEach(id=>{
    const c=$(id+'Crop');c.width=cw;c.height=ch;
    c.getContext('2d').drawImage($(id),x,y,cw,ch,0,0,cw,ch);
  });
}
function mark(){
  const {W,H,spectrum}=frame;
  const c=$('spectrum'),ctx=paint(c,spectrum,W,H);
  $('center').textContent=pair?'±('+pair.join(', ')+')':'No pair';
  if(!pair)return;
  ctx.strokeStyle='#51ffca';ctx.lineWidth=Math.max(1,Math.min(W,H)/140);
  for(const sign of [-1,1]){
    const x=Fourier.wrap(W/2+sign*pair[0],W),y=Fourier.wrap(H/2+sign*pair[1],H);
    ctx.beginPath();ctx.ellipse(x,y,Math.max(W/35,value('sigma')),Math.max(H/35,value('sigma')),0,0,Math.PI*2);ctx.stroke();
  }
}
function render(){
  const {w,h,data}=image;
  $('source').textContent=name+'  /  '+w+' × '+h+' px  /  Grayscale';
  fields.forEach(id=>$(id+'Out').value=value(id)+(id==='blur'?' px':id==='sigma'?' bins':''));
  $('sim').setAttribute('aria-pressed',sim);
  $('real').setAttribute('aria-pressed',!sim);
  for(const id of ['noise','known','reference','csv'])$(id).hidden=!sim;
  $('context').textContent=sim?'Compare each result with the clean source.':'Select interference in the spectrum below.';
  frame=Fourier.prepare(image,sim?value('amp'):0,value('u'),value('v'));
  if(selection==='known')pair=value('u')||value('v')?[value('u'),value('v')]:null;
  if(selection==='suggested')pair=Fourier.suggest(frame);
  $('gridSize').textContent=frame.W+' × '+frame.H;
  mark();
  const results={input:frame.input,low:Fourier.filter(frame,'low',value('blur')),
    notch:Fourier.filter(frame,'notch',value('sigma'),pair?[pair]:[])};
  scores={};
  keys.forEach(id=>{
    paint($(id),results[id],w,h);
    const box=$(id+'Scores');
    if(sim){
      const m=scores[id]=Fourier.metrics(data,results[id],w,h);
      box.innerHTML='<span>PSNR<b>'+(isFinite(m.psnr)?m.psnr.toFixed(2):'∞')+' dB</b></span><span>SSIM<b>'+m.ssim.toFixed(4)+'</b></span>';
    }else box.textContent=({input:'Original grayscale image',low:'Blur σ = '+value('blur')+' px',notch:pair?'Notch σ = '+value('sigma')+' bins':'No filter applied'})[id];
  });
  $('message').textContent=!pair?'No notch applied. Click a bright point away from the centre or try “Suggest peak”.':
    selection==='suggested'?'Estimated peak. Check for lost detail because a real texture can also produce a bright peak.':
    selection==='manual'?'Manual selection. Click another point to move both notches.':
    !value('amp')?'Noise is off. Any difference from the reference is detail lost during filtering.':
    'The marked peaks match the added stripes. Click elsewhere in the spectrum to test a different pair.';
  $('foot').textContent=sim?'Higher PSNR and SSIM mean a closer match to the reference.':'A clean reference is required for PSNR and SSIM.';
  detail();
}
function select(mode,point=null){selection=mode;pair=point;render()}
function reset(){
  for(const key of fields)$(key).value=$(key).defaultValue;
  select(sim?'known':'none');
}
function source(next,label,synthetic){
  image=next;name=label;sim=synthetic;
  $('u').max=Fourier.extent(next.w)/2-1;
  $('v').max=Fourier.extent(next.h)/2-1;
  $('v').min=-Number($('v').max);
  reset();
}
$('sim').onclick=()=>{sim=true;select('known')};
$('real').onclick=()=>{sim=false;select('none')};
$('reset').onclick=reset;
$('example').onchange=e=>{
  request++;
  source(Fourier.sample(+e.target.value),e.target.selectedOptions[0].text,true);
};
$('suggest').onclick=()=>select('suggested');
$('clear').onclick=()=>select('none');
$('known').onclick=()=>select('known');
$('spectrum').onclick=e=>{
  const {W,H}=frame,r=e.target.getBoundingClientRect();
  const u=Math.min(W-1,Math.floor(W*(e.clientX-r.left)/r.width))-W/2;
  const v=Math.min(H-1,Math.floor(H*(e.clientY-r.top)/r.height))-H/2;
  if(u||v)select('manual',[u,v]);
  else $('message').textContent='The centre represents mean brightness. Select a point away from it.';
};
let pending=0;
for(const id of fields)$(id).oninput=()=>{
  if(id==='u'||id==='v')selection='known';
  cancelAnimationFrame(pending);pending=requestAnimationFrame(render);
};
function preview(id){
  $('caption').textContent=names[id]||'Quick guide';
  $('large').hidden=!id;$('instructions').hidden=!!id;
  if(id==='ref')paint($('large'),image.data,image.w,image.h);
  else if(id){
    const c=$('large');c.width=image.w;c.height=image.h;c.getContext('2d').drawImage($(id),0,0);
  }
  $('modal').showModal();
}
$('reference').onclick=()=>preview('ref');
$('help').onclick=()=>preview();
$('close').onclick=()=>$('modal').close();
function download(url,file){
  const a=document.createElement('a');a.href=url;a.download=file;
  document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),5000);
}
for(const id of keys){
  $(id).parentElement.onclick=()=>preview(id);
  $(id).onpointermove=e=>{
    const r=e.target.getBoundingClientRect(),s=Math.min(r.width/image.w,r.height/image.h);
    lastX=.5+(e.clientX-r.left-r.width/2)/(s*image.w);
    lastY=.5+(e.clientY-r.top-r.height/2)/(s*image.h);
    detail();
  };
  document.querySelector('[data-save="'+id+'"]').onclick=()=>$(id).toBlob(blob=>{
    if(blob)download(URL.createObjectURL(blob),'FourierLab-'+id+'.png');
  });
}
$('csv').onclick=()=>{
  const rows=['method,width,height,amplitude,u,v,blur_sigma,notch_sigma,selection,center_u,center_v,psnr_db,ssim'];
  for(const id of keys)rows.push([id,image.w,image.h,...fields.map(value),selection,...(pair||['','']),scores[id].psnr,scores[id].ssim].join(','));
  download(URL.createObjectURL(new Blob([rows.join('\r\n')],{type:'text/csv'})),'FourierLab-results.csv');
};
$('load').onclick=()=>$('file').click();
$('file').onchange=async e=>{
  const file=e.target.files[0];if(!file)return;
  const token=++request;
  e.target.value='';
  const url=URL.createObjectURL(file);
  try{
    if(!/^image\/(png|jpeg|webp|bmp)$/.test(file.type))throw Error();
    const img=new Image();img.src=url;await img.decode();
    if(token!==request)return;
    const scale=Math.min(1,512/Math.max(img.naturalWidth,img.naturalHeight));
    const w=Math.round(img.naturalWidth*scale),h=Math.round(img.naturalHeight*scale);
    if(Math.min(w,h)<8)throw Error();
    const c=document.createElement('canvas');c.width=w;c.height=h;
    const ctx=c.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,w,h);
    ctx.imageSmoothingQuality='high';ctx.drawImage(img,0,0,w,h);
    const rgba=ctx.getImageData(0,0,w,h).data;
    const data=Uint8Array.from({length:w*h},(_,i)=>Math.round(.299*rgba[4*i]+.587*rgba[4*i+1]+.114*rgba[4*i+2]));
    $('example').value='file';source({w,h,data},file.name,false);
  }catch{
    if(token===request)$('message').textContent='Cannot open this file. Choose a PNG, JPEG, BMP or WebP with at least 8 pixels on each side after scaling.';
  }finally{URL.revokeObjectURL(url)}
};
render();
