"use strict";
// The browser and the command-line experiments share this numerical core.
const Fourier = (() => {
const tau = 2 * Math.PI;
const byte = x => Math.max(0, Math.min(255, Math.round(x)));
const extent = n => 2 ** Math.ceil(Math.log2(Math.max(2, n)));
const signed = (i,n) => i >= n/2 ? i-n : i;
const wrap = (x,n) => ((x % n) + n) % n;
function pattern(x,y){
  const a=x-70,b=y-72,r=Math.hypot(a,b);
  if(r<6)return 128;
  if(r<54)return Math.cos(20*Math.atan2(b,a))>0?194:61;
  if(r<57)return 65;
  if(x>=142&&x<238&&y>=18&&y<126){
    const row=Math.floor((y-18)/28);
    if((y-18)%28<23)return Math.floor((x-142)/(8>>row))%2?185:70;
  }
  if(x>=16&&x<240&&y>=144&&y<186)return 55+21*Math.floor((x-16)/28);
  if(x>=16&&x<240&&y>=200&&y<240)return 56+(x-16)*0.64;
  return 142;
}


function sample(kind=0) {
  const data = new Uint8Array(256*256);
  for(let i=0;i<data.length;i++){
    const x=i%256,y=i>>8;
    // A resolution target, a smooth field and a periodic textile-like texture.
    const z = kind===0 ? pattern(x,y) : kind===1
      ? 130+58*Math.sin(tau*x/256)*Math.cos(2*tau*y/256)+16*Math.cos(5*tau*x/256)
      : 126+28*Math.cos(tau*(35*x+21*y)/256)+24*Math.sin(tau*(13*x-15*y)/256)
          +12*Math.cos(tau*8*y/256);
    data[i]=byte(z);
  }
  return {data,w:256,h:256};
}
// In-place radix-2 butterflies. Each line can be a row or a column.
function fft2(re,im,W,H,inverse=false) {
  if(W*H!==re.length || im.length!==re.length || (W&(W-1)) || (H&(H-1)))
    throw Error('Invalid FFT dimensions');
  for(const [n,stride,lines,step] of [[W,1,H,W],[H,W,W,1]]){
    for(let line=0;line<lines;line++){
      const start=line*step;
      for(let i=1,j=0;i<n;i++){
        let bit=n>>1;
        while(j&bit){j^=bit;bit>>=1}
        j^=bit;
        if(i<j){
          const a=start+i*stride,b=start+j*stride;
          [re[a],re[b]]=[re[b],re[a]];
          [im[a],im[b]]=[im[b],im[a]];
        }
      }
      for(let len=2;len<=n;len*=2){
        for(let j=0;j<len/2;j++){
          const t=(inverse?1:-1)*tau*j/len,c=Math.cos(t),s=Math.sin(t);
          for(let i=j;i<n;i+=len){
            const a=start+i*stride,b=a+stride*len/2;
            const u=c*re[b]-s*im[b],v=s*re[b]+c*im[b];
            re[b]=re[a]-u; im[b]=im[a]-v;
            re[a]+=u; im[a]+=v;
          }
        }
      }
    }
  }
  if(inverse)for(let i=0;i<re.length;i++){re[i]/=re.length; im[i]/=re.length}
}
// Reflect the right and bottom edges. Synthetic interference is generated
// across the full FFT grid so the selected frequency is in FFT bins.
function prepare({data,w,h},amp=0,u=36,v=21) {
  const W=extent(w),H=extent(h),size=W*H;
  const re=new Float64Array(size),im=new Float64Array(size);
  const input=new Uint8Array(w*h),spectrum=new Uint8Array(size);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const src=(y<h?y:2*h-1-y)*w+(x<w?x:2*w-1-x);
    const z=byte(data[src]+amp*Math.sin(tau*(u*x/W+v*y/H)));
    re[y*W+x]=z;
    if(x<w&&y<h)input[y*w+x]=z;
  }
  fft2(re,im,W,H);
  for(let i=0;i<size;i++){
    const x=signed(i%W,W),y=signed(Math.floor(i/W),H);
    spectrum[(y+H/2)*W+x+W/2]=byte(31*Math.log1p(Math.hypot(re[i],im[i])/Math.sqrt(size)));
  }
  return {w,h,W,H,input,spectrum,re,im};
}
// Fourier-domain Gaussian low-pass or a product of conjugate notch pairs.
// Periodic distance keeps masks symmetric even near the Nyquist boundary.
function filter(frame,method,sigma,pairs=[]){
  const {re,im,w,h,W,H}=frame;
  if(!(sigma>0))throw Error('Positive sigma required');
  const a=new Float64Array(W*H),b=new Float64Array(W*H);
  const dist=(t,n)=>Math.min(Math.abs(t),n-Math.abs(t))**2;
  const k=-1/(2*sigma*sigma),f=-0.5*(tau*sigma)**2;
  for(let i=0;i<a.length;i++){
    const x=signed(i%W,W),y=signed(Math.floor(i/W),H);
    let gain=1;
    if(method==='low')gain=Math.exp(f*((x/W)**2+(y/H)**2));
    else if(i!==0)for(const [u,v] of pairs){
      gain*=1-Math.exp(k*(dist(x-u,W)+dist(y-v,H)));
      gain*=1-Math.exp(k*(dist(x+u,W)+dist(y+v,H)));
    }
    a[i]=gain*re[i]; b[i]=gain*im[i];
  }
  fft2(a,b,W,H,true);
  const out=new Uint8Array(w*h);
  for(let i=0;i<out.length;i++)out[i]=byte(a[Math.floor(i/w)*W+i%w]);
  return out;
}
// Strongest peak above its local log-magnitude background. This is a
// suggestion only. Real texture can produce an equally strong peak.
function suggest({spectrum:s,W,H}){
  let best=0,pair=null;
  for(let y=H/2;y<H;y++)for(let x=0;x<W;x++){
    const u=x-W/2,v=y-H/2;
    if(u*u+v*v<64 || (v===0&&u<=0))continue;
    const value=s[y*W+x];
    if(value<70)continue;
    let sum=0;
    for(const dx of [-3,0,3])for(const dy of [-3,0,3])
      if(dx||dy)sum+=s[wrap(y+dy,H)*W+wrap(x+dx,W)];
    const score=value-sum/8;
    if(score>best){best=score;pair=[u,v]}
  }
  return pair;
}
// SSIM: non-overlapping 8x8 windows, population moments, partial edge
// blocks weighted by pixel count. PSNR uses the same rounded 8-bit pixels.
function metrics(ref,out,w,h){
  let err=0,total=0;
  const c1=2.55**2,c2=7.65**2;
  for(let y=0;y<h;y+=8)for(let x=0;x<w;x+=8){
    let n=0,s=0,t=0,ss=0,tt=0,st=0;
    for(let j=y;j<Math.min(h,y+8);j++)for(let i=x;i<Math.min(w,x+8);i++){
      const a=ref[j*w+i],b=out[j*w+i];
      s+=a;t+=b;ss+=a*a;tt+=b*b;st+=a*b;n++;err+=(a-b)**2;
    }
    s/=n;t/=n;
    total+=n*(2*s*t+c1)*(2*(st/n-s*t)+c2)/
      ((s*s+t*t+c1)*((ss+tt)/n-s*s-t*t+c2));
  }
  return {psnr:10*Math.log10(255**2*w*h/err),ssim:total/(w*h)};
}
return {sample,fft2,prepare,filter,suggest,metrics,wrap,extent};
})();
if(typeof module!=='undefined')module.exports=Fourier;
