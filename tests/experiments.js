"use strict";
// Run from the repository root. No packages or web services are required.
const fs=require('node:fs'),F=require('../src/processing');
const rows=['source,amplitude,u,v,method,center_u,center_v,psnr_db,ssim'];
for(let j=0;j<3;j++){
  const image=F.sample(j);
  for(const amp of [20,44])for(const u of [36,36.5]){
    const v=21,f=F.prepare(image,amp,u,v);
    const trial=(method,out,pair=[])=>{
      const m=F.metrics(image.data,out,image.w,image.h);
      rows.push([['chart','smooth','texture'][j],amp,u,v,method,pair[0],pair[1],m.psnr.toFixed(4),m.ssim.toFixed(6)].join(','));
    };
    trial('input',f.input);
    trial('low',F.filter(f,'low',2));
    trial('known',F.filter(f,'notch',1.5,[[u,v]]),[u,v]);
    const p=F.suggest(f);
    trial('suggested',F.filter(f,'notch',1.5,p?[p]:[]),p||[]);
  }
}
fs.writeFileSync('docs/results.csv',rows.join('\n')+'\n');
console.log('Saved '+(rows.length-1)+' measurements to docs/results.csv');
