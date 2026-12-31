import letters from '../album/letters.json';
import { canvasTexture } from '../core/builder';
import { Rng } from '../core/math';
import { byNumber } from '../waypoint/radio';
import { printAt } from '../waypoint/plates';
import type { Binding } from './bindings';

type Ink=CanvasRenderingContext2D;
const mail:Record<number,readonly string[]>=letters;
const wine='#822f23', black='#30211d', gilt='#9a6f43';
const w=840,h=1180;
const middle=w/2;

function stock(right:boolean){
  return canvasTexture(w,h,c=>{
    c.fillStyle=right?'#ffedcb':'#e7d2a5';
    c.fillRect(0,0,w,h);
    const ink=new Rng(right?194:83);
    for(let i=0;i<9200;i++){
      c.fillStyle=ink.chance(.57)?'#9c734412':'#ffffe62a';
      c.fillRect(ink.range(0,w),ink.range(0,h),ink.range(1,7),ink.range(1,3));
    }
    const gutter=c.createLinearGradient(right?0:w,0,right?w:0,0);
    for(const [k,v] of [[0,'#2b140d77'],[.04,'#76512a39'],[.137,'#794e2810'],[.325,'#ffffdf16'],
        [.834,'#fffbdf0d'],[.982,'#5d3f190a'],[1,'#76552e36']] as const)gutter.addColorStop(k,v);
    c.fillStyle=gutter;c.fillRect(0,0,w,h);
    c.strokeStyle='#90572e60';c.lineWidth=2;c.strokeRect(24,24,w-48,h-48);
    c.lineWidth=1;c.strokeRect(30,30,w-60,h-60);
  });
}

function caption(c:Ink,line:string,x:number,y:number,font:string,ink=black,width=693) {
  c.font=font;
  c.textAlign='center';
  c.textBaseline='alphabetic';
  c.fillStyle=ink;
  c.fillText(line,x,y,width);
}

function wave(c:Ink,y:number) {
  c.strokeStyle=gilt;c.lineWidth=2;
  for(const s of [-1,1]){
    c.beginPath();c.moveTo(middle+24*s,y);c.lineTo(middle+s*274,y);c.stroke();
    c.beginPath();
    c.moveTo(middle,y);
    c.bezierCurveTo(middle-9,y+10*s,middle-4,y+12*s,middle,y+17*s);
    c.bezierCurveTo(middle+4,y+12*s,middle+9,y+10*s,middle,y);
    c.stroke();
  }
}

function lines(c:Ink,text:readonly string[],size:number){
  c.font=`${size}px Georgia, serif`;
  return text.map(p=>{
    let line='';
    const rows:string[]=[];
    for(const word of p.split(/\s+/)){
      const trial=line?line+' '+word:word;
      if(line&&c.measureText(trial).width>679){rows.push(line);line=word}
      else line=trial;
    }
    if(line)rows.push(line);
    // Keep a short final word with its neighbours, as on a typeset
    // letter. Only move a word if both lines still fit at this size.
    for(let j=rows.length-1;j>0;j--){
      while(rows[j-1].includes(' ')){
        const split=rows[j-1].lastIndexOf(' ');
        const prior=rows[j-1].slice(0,split);
        const after=rows[j-1].slice(split+1)+' '+rows[j];
        const weight=(a:string,b:string)=>Math.abs(c.measureText(a).width-c.measureText(b).width);
        if(c.measureText(after).width>679||weight(prior,after)>=weight(rows[j-1],rows[j]))break;
        rows[j-1]=prior;rows[j]=after;
      }
    }
    return rows;
  });
}

// The set ranges from short notes to eight-paragraph letters. Adjust
// the type before setting it in ink. Nothing is ellipsised or scrolled.
export function write(c:Ink,text:readonly string[],destination:string) {
  caption(c,destination,middle,117,'bold 58px Georgia,serif',wine);
  wave(c,156);
  let size=51, rows:string[][]=[], taken=0;
  for(;size>=24;size--){
    rows=lines(c,text,size);
    taken=rows.reduce((total,p)=>total+p.length*size*1.21,0)+(rows.length-1)*size*.32;
    if(taken<=844)break;
  }
  c.fillStyle=black;c.textAlign='left';c.textBaseline='alphabetic';
  let y=178+(844-taken)*.41+size;
  for(const para of rows){
    for(const line of para){
      c.fillText(line,90,y);
      y+=size*1.21;
    }
    y+=size*.32;
  }
  caption(c,'Evelyn',613,1091,'italic 61px Georgia,serif',wine);
  c.beginPath();c.moveTo(505,1104);
  c.quadraticCurveTo(712,1075,742,1105);c.strokeStyle='#7b3520be';c.lineWidth=2;c.stroke();
  return {size,height:taken,lines:rows.flat()};
}

function print(c:Ink,b:Binding,image?:HTMLImageElement) {
  const r=byNumber.get(b.n)!;
  caption(c,'LETTERS FROM THE LINE',413,157,'bold 44px Georgia,serif',black);
  wave(c,206);
  c.save();
  c.translate(middle-6,511);c.rotate(-.038);
  c.shadowBlur=18;c.shadowOffsetY=13;c.shadowColor='#2514067d';
  c.fillStyle='#fff5d8';c.fillRect(-337,-215,674,431);
  c.shadowColor='transparent';
  c.fillStyle=b.accent;c.fillRect(-320,-198,640,370);
  if(image){
    const s=Math.max(640/image.naturalWidth,370/image.naturalHeight);
    const wide=640/s,high=370/s;
    c.drawImage(image,(image.naturalWidth-wide)/2,(image.naturalHeight-high)/2,wide,high,-320,-198,640,370);
  }else caption(c,b.code,0,28,'italic 128px Georgia,serif','#ffdf9e');
  for(const dx of [-1,1])for(const dy of [-1,1]){
    c.beginPath();c.moveTo(343*dx,220*dy);
    c.lineTo(343*dx,159*dy);c.lineTo(280*dx,220*dy);c.closePath();
    c.fillStyle='#593a24';c.fill();c.strokeStyle='#c69255';c.stroke();
  }
  c.restore();
  caption(c,r.titleEn,middle,827,'italic 48px Georgia,serif');
  caption(c,r.artist,middle,883,'34px Georgia,serif');
  c.save();c.translate(407,1029);c.rotate(-.15);
  c.strokeStyle=wine;c.lineWidth=3;
  for(const r of [79,70]){c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.stroke()}
  caption(c,b.code,0,24,'bold 68px Georgia,serif',wine);
  c.restore();
  for(const x of [176,639]){
    caption(c,x<300?'NIGHT':'POST',x,1044,'bold 30px Georgia,serif',wine);
    c.fillStyle='#873721bd';c.fillRect(x-88,995,176,2);c.fillRect(x-88,1065,176,2);
  }
}

/** One print, one letter and two permanent sheets, regardless of how
 * many books a visitor handles. Ignore a late print of a returned book. */
export class Stationery {
  private readonly paper=[stock(false),stock(true)];
  private waiting?:HTMLImageElement;
  readonly leaves=this.paper.map(()=>canvasTexture(w,h,()=>{}));
  type?:ReturnType<typeof write>;
  summary='';
  private lay(index:number) {
    const leaf=this.leaves[index];
    const ink=leaf.image.getContext('2d')!;
    ink.drawImage(this.paper[index].image,0,0);
    leaf.needsUpdate=true;
    return ink;
  }
  cancel(){
    if(this.waiting)this.waiting.onload=this.waiting.onerror=null;
    this.waiting=undefined;
  }
  set(b:Binding) {
    this.cancel();
    const n=b.n;
    const name=byNumber.get(n)!.place;
    this.summary=`${name}. ${b.code}. Evelyn’s letter. ${mail[n].join(' ')}`;
    this.type=write(this.lay(1),mail[n],name);
    print(this.lay(0),b);
    const picture=this.waiting=new Image();
    picture.decoding='async';
    picture.onload=()=>{
      if(this.waiting!==picture)return;
      print(this.lay(0),b,picture);
      this.cancel();
    };
    picture.onerror=()=>{if(this.waiting===picture)this.cancel()};
    picture.src=printAt(n,'Street');
  }
}
