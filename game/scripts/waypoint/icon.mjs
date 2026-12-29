/** Render the same three stops used on the bus, departure board and book. */
import {writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {lineMark} from '../../src/waypoint/terminus.ts';
import {quietPage} from '../../tests/quiet.mjs';
import assert from 'node:assert/strict';

const browser=await chromium.launch({args:['--disable-gpu','--mute-audio']});
try {
 const page=await browser.newPage();
 await page.addInitScript(quietPage);
 await page.goto('about:blank');
 const emblem=lineMark.slice(lineMark.indexOf('>')+1,lineMark.lastIndexOf('</svg>'));
 for(const [name,size] of [['192',192],['512',512],['180',180],['mask',512]]){
   const mask=name==='mask';
   const art=`<svg width="512" height="512" viewBox="0 0 128 128" xmlns="http://www.w3.org/2000/svg">
    <defs><linearGradient x1="0" y1="0" x2="1" y2="1" id="sky"><stop stop-color="#723434"/><stop offset="1" stop-color="#1a1016"/></linearGradient></defs>
    <rect width="128" height="128" rx="${mask?0:25}" fill="url(#sky)"/>
    ${mask?'':'<rect x="5" y="5" width="118" height="118" rx="21" stroke="#d1ad6b" stroke-width="1.4" fill="none"/>'}
    <g transform="translate(64 64) scale(${mask?.91:1}) translate(-50 -32)">${emblem}</g>
   </svg>`;
   if(name==='512')await writeFile('public/waypoint.svg',art+'\n');
   const encoded=await page.evaluate(async ([size,svg])=>{
      const img=new Image();
      img.src='data:image/svg+xml,'+encodeURIComponent(svg);
      await img.decode();
      const canvas=document.createElement('canvas');
      canvas.width=canvas.height=size;
      canvas.getContext('2d').drawImage(img,0,0,size,size);
      return canvas.toDataURL('image/png').split(',')[1];
   },[size,art]);
   const image=Buffer.from(encoded,'base64');
   assert.equal(image.readUInt32BE(16),size);
   await writeFile('public/waypoint-'+name+'.png',image);
 }
}finally{await browser.close()}
