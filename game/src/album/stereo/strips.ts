import * as T from 'three';
import { byNumber } from '../../waypoint/radio';
import { keys, titleSlots } from './face';
import { bankFor, labelFor, pressingFor } from './codes';

type Ink=CanvasRenderingContext2D;
const left=64,top=456,width=544,height=392,other=224,scale=2.5;
export const u=(x:number)=>(x-left)/width;
export const v=(y:number,slot=0)=>1-(y-top+slot*other)/height;
const ink='#311d16', scarlet='#992c20', dusk='#163b40';
const serif='Georgia,serif';

function slab(g:Ink,x:number,y:number,w:number,h:number,r:number,c:string|CanvasGradient){
  g.fillStyle=c;
  g.beginPath();g.roundRect(x,y,w,h,r);g.fill();
}

// Long titles own both halves of the ticket. Break at a word and balance
// the actual ink lengths. An unusually long artist line can be abbreviated
// here, with the complete credit one press away on the large-print rack.
function split(g:Ink,title:string){
  g.font='bold 12.25px '+serif;
  if(g.measureText(title).width<134)return;
  let best=Infinity;
  let pair:string[]|undefined;
  const words=title.split(/\s+/);
  for(let i=1;i<words.length;i++){
    const a=words.slice(0,i).join(' '),b=words.slice(i).join(' ');
    const cost=Math.max(g.measureText(a).width,g.measureText(b).width);
    if(cost<best){best=cost;pair=[a,b]}
  }
  return pair;
}
function type(g:Ink,line:string,y:number,size:number,family:string,credit=false){
  g.font=`bold ${size}px ${family}`;
  const span=106;
  const measure=()=>g.measureText(line).width;
  const w=measure();
  if(w>span){
    size=Math.max(credit?9.8:10.1,size*Math.max(.73,span/w));
    g.font=`bold ${size}px ${family}`;
  }
  if(credit && measure()>span*1.27){
    const chars=Array.from(line);
    do {chars.pop();line=chars.join('').trimEnd()+'…'} while(chars.length>2&&measure()>span*1.15);
  }
  g.fillText(line,87,y,span);
}

function card(g:Ink,n:number,on:boolean){
  const record=byNumber.get(n);
  const paper=g.createLinearGradient(0,0,0,44);
  const shades=on?['#ffce62','#fff1b5','#ffe9a1','#ffbe57']:['#d4b389','#fff4da','#faebca','#d8be95'];
  shades.forEach((s,i)=>paper.addColorStop([0,.18,.78,1][i],s));
  slab(g,0,0,144,44,1.8,paper);
  if(!record){
    slab(g,3,2,138,40,2,'#573b2f');
    for(const x of [64,72,80])slab(g,x,21,2,2,1,'#ffdda8');
    return;
  }
  slab(g,2,2,28.5,40,2,on?scarlet:dusk);
  g.strokeStyle='#ffdc927d';g.lineWidth=.48;
  g.strokeRect(3.6,3.6,25.3,36.8);
  g.font='bold 16px monospace';g.fillStyle='#fff6d9';
  g.fillText(labelFor(n),16.25,22,24);
  const pair=split(g,record.titleEn);
  g.fillStyle=ink;
  type(g,pair?.[0]??record.titleEn,12,13.85,serif);
  if(pair)type(g,pair[1],32.8,13.85,serif);
  else {
    g.fillStyle='#50312a';
    type(g,record.artist,32.75,10.8,'Arial, sans-serif',true);
  }
  g.fillStyle='#2b080626';g.fillRect(0,21.65,144,.69);
  g.fillStyle='#fff6d457';g.fillRect(0,22.42,144,.36);
  for(const x of [1,141.4]){
    slab(g,x,20,1.6,4,.7,'#381914');
    slab(g,x,20.6,1.6,1.6,.5,'#eac889');
  }
}

function keywork(g:Ink,lit:string){
  for(const x of [86,586]){
    slab(g,x-15,629,30,44,4,'#c7b691');
    slab(g,x-12,632,24,38,3,'#54171a');
    g.font='bold 28px Georgia,serif';g.fillStyle='#ffebc7';
    g.fillText(x<336?'‹':'›',x,650);
  }
  const key=(stops:string[])=>{
    const enamel=g.createLinearGradient(0,638,0,35+638);
    stops.forEach((s,i)=>enamel.addColorStop([0,.22,.76,1][i],s));
    return enamel;
  };
  const ivory=key(['#926549','#fff7db','#ffeed0','#c39c63']);
  const honey=key(['#af3922','#ffb14e','#ffdf76','#b74421']);
  for(let i=0;i<keys.length;i++){
    const x=114+i*23.5;
    slab(g,x,638,20,35,2.2,lit.includes(keys[i])?honey:ivory);
    g.fillStyle='#ffffff91';g.fillRect(x+2,642,16,.8);
    g.fillStyle=ink;g.font='bold 15px '+serif;
    g.fillText(keys[i],x+10,656.5,18);
  }
}

/** Two nine-ticket sets in one small atlas. One half is still on the
 * outgoing leaves. Only a bank or highlight change needs fresh ink. */
export class PrintingPress {
  readonly map:T.CanvasTexture;
  private readonly g:Ink;
  private bank='';
  private signature='';
  slot=0;
  constructor(){
    const c=document.createElement('canvas');
    c.width=width*scale;c.height=height*scale;
    this.g=c.getContext('2d')!;
    this.g.scale(scale,scale);
    this.g.translate(-left,-top);
    this.g.textAlign='center';this.g.textBaseline='middle';
    this.map=new T.CanvasTexture(c);
    this.map.colorSpace=T.SRGBColorSpace;
    this.map.anisotropy=4;
  }
  print(display:string,n:number){
    const signature=display+'/'+n;
    if(signature===this.signature)return false;
    this.signature=signature;
    const bank=display[0]||'';
    const changed=!!this.bank&&this.bank!==bank;
    if(changed)this.slot=1-this.slot;
    this.bank=bank;
    const g=this.g;
    const tracks=bankFor(pressingFor(bank+'1')??n);
    g.save();
    g.translate(0,other*this.slot);
    g.fillStyle='#311e16';g.fillRect(left,top,width,162);
    for(const [i,{x,y}] of titleSlots.entries()){
      g.save();g.translate(x,y);
      card(g,tracks[i],!!tracks[i]&&tracks[i]===n);
      g.restore();
    }
    g.restore();
    g.fillStyle='#39271d';g.fillRect(left,620,width,59);
    keywork(g,display);
    this.map.needsUpdate=true;
    return changed;
  }
}
