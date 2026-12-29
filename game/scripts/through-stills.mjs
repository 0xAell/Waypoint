// Select in-engine frames from the same uncut roll used by through-cut.
// node scripts/through-stills.mjs captures/movie4
import { readFileSync, mkdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join, resolve } from 'node:path';
import assert from 'node:assert/strict';
const roll = resolve(process.argv[2] || 'captures/movie4');
const takes = JSON.parse(readFileSync(join(roll, 'itinerary.json'),'utf8'));
const shelf = 'docs/media/through';
mkdirSync(shelf,{recursive:true});
for (const [name, fraction] of Object.entries({
  curb:.49, rotunda:.47, dash:.69, bend:.68, handover:.38,
  rain:.51, regulars:.42, stop:.47, enter:.5, lamps:.61, tools:.48,
  pod:.33, afloat:.48, deck:.36, orison:.27, '1936':.51,
  vesper:.39, lake:.53, canopy:.5, night:.47, west:.48, works:.42,
})){
 const shot=takes.find(t=>t.name===name);
 assert(shot,'Missing take '+name);
 const number=Math.round((shot.count-1)*fraction);
 const frame=join(roll,name+'-'+String(number).padStart(4,'0')+'.jpg');
 const file=join(shelf,name+'.jpg');
 const result=spawnSync('ffmpeg',[
    '-hide_banner','-loglevel','error','-threads','1','-filter_threads','1','-y','-i',frame,
    '-vf','scale=1600:900:flags=lanczos','-q:v','3','-pix_fmt','yuvj420p','-threads','1','-frames:v','1',file,
 ],{stdio:'inherit'});
 assert.equal(result.status,0,'Export failed at '+frame);
 console.log(name,number,file);
}