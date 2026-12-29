import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { serveTests } from './album-server.mjs';
const json=path=>JSON.parse(readFileSync(path,'utf8'));
const songs=json('src/album/list.json');
const routes=json('src/waypoint/routes.json');
const music=json('src/waypoint/score.json');
const letters=json('src/album/letters.json');
const lineCount=Object.values(letters).flat().length;
const side = new Map();
for (const s of music){
 const raw=readFileSync('public/orchestra/'+s.name+'.mp3');
 assert.equal(createHash('sha256').update(raw).digest('hex'),s.sha256);
 assert.ok(s.peak<-.15&&s.loudness<-12&&s.loudness>-26);
 side.set(s.name,s);
}
await serveTests(async load=>{
 const {Library}=await load('library');
 const {validCues}=await load('programme');
 const {cuePair}=await load('clock');
 const base=new Library(songs);
 const pub=new Library(songs,null,undefined,true);
 const edition=JSON.stringify({version:1,tracks:[{...songs[0],length:126,recorded:true,checksum:'3'.repeat(64)}]});
 const priv=new Library(songs,edition);
 assert.equal(base.count,0);
 assert.equal(priv.count,1);
 assert.equal(pub.count,songs.length);
 assert.equal(pub.list.length,routes.length);
 assert.equal(new Set(routes.map(r=>r.music.map(m=>m.piece).join('+'))).size,routes.length);
 let checked=0;
 for(const item of routes){
  const n=item.number, entry=pub.track(n);
  assert.equal(entry.titleEn,item.place);
  assert.equal(pub.source(n).title,item.title);
  assert.equal(priv.track(n).title,item.title);
  assert.equal(pub.length(n),item.seconds);
  const cap=pub.cap(n);
  assert.ok(validCues(cap.cues));
  assert.equal(cap.timing,'letters');
  assert.deepEqual(cap.cues.map(l=>l.text),letters[n]);
  for(const c of cap.cues){
    assert.ok(c.start>=1.1&&c.end<item.seconds&&c.end-c.start>=Math.min(4,c.text.length/12));
    assert.equal(cuePair(cap.cues,(c.start+c.end)/2)[0].text,c.text);checked++;
  }
  let end=0;
  for(const m of item.music){
    assert.ok(m.at>=end-.001&&m.at-end<21,'spacing '+n);
    assert.ok(m.length<=side.get(m.piece).seconds+.01&&m.length>34);
    end=m.at+m.length;
  }
  assert.ok(end<=item.seconds+.005&&end>=item.seconds-21);
 }
 assert.equal(checked,lineCount);
 // A personal track should never play under unrelated original lines.
 const n=119;
 const audio=new File(['test'],'119.mp3');
 const words=new File(['1\n00:00:01,000 --> 00:00:03,000\nA window opens.'],'119.srt');
 assert.equal((await pub.attach([audio],n,{probe:async()=>34})).records,1);
 assert.equal(pub.cap(n),undefined);
 assert.equal(pub.length(n),34);
 assert.equal(pub.track(n).artist,'Marytale');
 await pub.attach([words]);
 assert.equal(pub.cap(n).timing,'timed');
 assert.equal(pub.cap(n).cues[0].text,'A window opens.');
 pub.unlink(n);
 assert.equal(pub.cap(n).timing,'letters');
 await pub.attach([words]);
 assert.equal(pub.cap(n).timing,'letters');
 await pub.forget(n);
 assert.equal(pub.track(n).titleEn,'Lantern Marsh');
 const ac=new AbortController();ac.abort();
 await assert.rejects(()=>pub.cut(119,{},ac.signal),e=>e.name==='AbortError');
 console.log('Public score ·',routes.length,'arrangements ·',lineCount,'letter cues · original songs and files isolated');
});
