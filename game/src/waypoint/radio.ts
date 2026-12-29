import routes from './routes.json';
import movements from './score.json';
import letters from '../album/letters.json';
import markers from '../album/saloon/sights.json';
import { miniature } from '../album/saloon/inserts';
import { readBytes } from '../album/programme';
import type { AlbumTrack, CaptionFile } from '../album/types';

export type Route = (typeof routes)[number];
export const byNumber=new Map(routes.map(r=>[r.number,r]));
const byName=new Map(movements.map(m=>[m.name,m]));
const prose: Record<number,readonly string[]>=letters;
export const musicTitle=(r:Route)=>r.music.map(m=>byName.get(m.piece)!.title).join('  /  ');

export interface Reading {
  route:Route;
  track:AlbumTrack;
  file:CaptionFile;
}

// The music changes at street level, but a passenger's gesture keeps its mark.
// Leave a little space to look away from the words at both important moments.
export function readingFor(track:AlbumTrack):Reading|undefined {
 const n=track.number, r=byNumber.get(n);
 if(!r||r.id!==track.id)return;
 const lines=prose[n],duration=r.seconds;
 const peak=(markers[n-1]?.[0]??.48)*duration;
 const visitor=miniature(n,duration)?.at??peak;
 const hop=(duration-4)/lines.length;
 const cues=lines.map((text,i)=>{
   const stay=Math.min(11.5,hop-1.7,Math.max(6,4.25+text.length/9.5));
   const left=2+hop*i, room=hop-stay;
   let start=left+(i===0?.02:i===lines.length-1?.88:.36)*room;
   for(const watch of [peak,visitor]){
    if(watch<start-2||watch>start+stay+2)continue;
    if(watch-2-stay>=left)start=watch-2-stay;
    else if(watch+2<=left+room)start=watch+2;
   }
   return {text,start:+start.toFixed(3),end:+(start+stay).toFixed(3)}
 });
 return {route:r,track:{...track,title:r.place,titleEn:r.place,artist:'Letters from the road'},
  file:{number:n,id:track.id,timing:'letters',source:'Evelyn’s letters',duration,cues}};
}

async function recording(name:string,signal?:AbortSignal){
 signal?.throwIfAborted();
 const movement=byName.get(name);
 if(!movement)throw Error('This movement is missing from the score.');
 const reel=document.getElementById('waypoint-music-'+movement.name)?.textContent;
 let bytes:ArrayBuffer;
 if(reel)bytes=readBytes(reel);
 else {
  const controller=new AbortController();
  const abort=()=>controller.abort();
  signal?.addEventListener('abort',abort,{once:true});
  const timer=setTimeout(abort,25000);
  try {
   const res=await fetch('./orchestra/'+movement.name+'.mp3',{signal:controller.signal,credentials:'omit',referrerPolicy:'no-referrer',mode:'same-origin',redirect:'error'});
   if(!res.ok)throw Error('The score is unavailable. You can still ride.');
   bytes=await res.arrayBuffer();
  }finally{
    clearTimeout(timer);
    signal?.removeEventListener('abort',abort);
  }
 }
 signal?.throwIfAborted();
 if(globalThis.crypto?.subtle){
    const bytesHash=await crypto.subtle.digest('SHA-256',bytes);
    const hex=Array.from(new Uint8Array(bytesHash),a=>a.toString(16).padStart(2,'0')).join('');
    if(hex!==movement.sha256) throw Error('This copy of the score changed. Refresh to load the current release.');
 }
 return bytes;
}

// On-demand cues only. The public edition needs no music service or account.
// Source files are bounded by the twelve local master names, never search input.
// Fill the gaps with the actual sound of that bus and its passengers.
export async function playScore(r:Route,c:BaseAudioContext,signal?:AbortSignal){
 signal?.throwIfAborted();
 const sr=c.sampleRate;
 const source=await Promise.all(r.music.map(m=>recording(m.piece,signal)));
 signal?.throwIfAborted();
 const out=c.createBuffer(2,Math.ceil(r.seconds*sr),sr);
 for(const [i,m] of r.music.entries()){
   signal?.throwIfAborted();
   const part=await c.decodeAudioData(source[i]);
   signal?.throwIfAborted();
   if(part.duration+.1<m.length)throw Error('A movement is incomplete.');
   const at=Math.round(m.at*sr), total=Math.min(part.length,Math.round(m.length*sr),out.length-at);
   const fade=Math.min(total/4, Math.ceil(sr*(part.duration-m.length>0.2?2.1:.12)));
   for(let ch=0;ch<2;ch++){
    const src=part.getChannelData(Math.min(ch,part.numberOfChannels-1)),dst=out.getChannelData(ch);
    dst.set(src.subarray(0,total),at);
    for(let j=0;j<fade;j++){
      const x=j/fade;
      dst[at+total-j-1]*=x*x*(3-2*x);
    }
   }
 }
 return out;
}
