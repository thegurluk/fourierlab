"use strict";
const assert=require('node:assert/strict');
const F=require('../src/processing.js');
const image=F.sample(),frame=F.prepare(image,44,36,21);
function quality(out){return F.metrics(image.data,out,256,256)}
const restored=F.filter(frame,'notch',1.5,[[36,21]]);
assert.deepEqual(F.suggest(frame),[36,21]);
assert.equal(quality(frame.input).psnr.toFixed(2),'18.26');
assert.equal(quality(restored).psnr.toFixed(2),'53.73');
assert.equal(quality(F.filter(frame,'low',2)).psnr.toFixed(2),'19.98');
assert.deepEqual(quality(image.data),{psnr:Infinity,ssim:1});
assert.equal(quality(restored).ssim.toFixed(4),'0.9988');
assert.deepEqual(F.filter(frame,'notch',1.5,[[-36,-21]]),restored);
assert.deepEqual(F.filter(frame,'notch',1.5),frame.input);
assert.ok(quality(F.filter(frame,'notch',1.5,[[12,12]])).psnr<20);
const flat={w:35,h:43,data:new Uint8Array(35*43).fill(118)};
assert.deepEqual(F.filter(F.prepare(flat),'notch',9,[[1,1]]),flat.data);
assert.equal(F.suggest(F.prepare(flat)),null);
for(const [w,h] of [[311,175],[13,21],[8,512],[80,80]]){
  const data=Uint8Array.from({length:w*h},(_,i)=>i*31%256);
  const f=F.prepare({data,w,h});
  assert.deepEqual(F.filter(f,'notch',1),data);
  assert.equal(F.filter(f,'low',2).length,w*h);
  const real=f.re.slice(),imag=f.im.slice();
  F.fft2(real,imag,f.W,f.H,true);
  for(let i=0;i<real.length;i++){
    assert.ok(Math.abs(imag[i])<1e-8);
    if(i%f.W<w && Math.floor(i/f.W)<h)
      assert.ok(Math.abs(real[i]-data[Math.floor(i/f.W)*w+i%f.W])<1e-8);
  }
}
console.log('PASS: rectangular FFT, padding, DC, symmetry, peak selection, PSNR and block SSIM.');
