import * as T from 'three';
import { canvasTexture } from '../../core/builder';
import { Rng } from '../../core/math';
import { labelFor } from './codes';

const tau=Math.PI*2;
const pigments=['#ae271b','#0d6464','#78283c','#235080','#7f2c1c','#345241','#703146','#1d4e59','#97322c','#493661'];
type Brush=CanvasRenderingContext2D;

function disk(g:Brush,r:number,color:string){
  g.fillStyle=color;
  g.beginPath();
  g.arc(0,0,r,0,tau);
  g.fill();
}

// The groove pattern is circular, so its changing highlights stay put in
// the light. The printed label and the run-out inscription rotate inside it.
export function grooves(){
  return canvasTexture(768,768,g=>{
    g.translate(384,384);
    const beam=g.createConicGradient(-.63,0,0);
    for(let i=0;i<=256;i++){
      const a=i/256*tau;
      const broad=Math.pow(Math.cos(a-.075),18);
      const fine=Math.pow(Math.cos(a+.05),132);
      const warm=Math.pow(Math.sin(a+.62),10);
      const k=broad*(.41+.54*fine)+.08*warm;
      beam.addColorStop(i/256,`rgb(${6+96*k+19*warm} ${7+98*k+13*warm} ${15+114*k+16*warm})`);
    }
    g.fillStyle=beam;
    g.fillRect(-385,-385,770,770);
    const rng=new Rng(26);
    for(let i=146;i<385;i+=1.83){
      if(i>350&&i<360)continue;
      g.beginPath();g.arc(0,0,i,0,tau);
      g.lineWidth=i%8<2?.93:.76;
      g.strokeStyle=i<164?'#ffefdd28':i%6>1?'#cabffe33':'#010311a6';
      g.stroke();
      const a=rng.range(.1,tau);
      g.beginPath();g.arc(0,0,i,a,a+.48);
      g.strokeStyle='#fffaf423';g.stroke();
    }
    for(const r of [139,142,160,362,381]){
      g.beginPath();g.arc(0,0,r,0,tau);g.lineWidth=2;
      g.strokeStyle=r===381?'#fff1b189':'#ffeacd35';g.stroke();
    }
  });
}

export function printLabel(map:T.CanvasTexture,n:number){
  const g:Brush=map.image.getContext('2d')!;
  g.save();g.translate(192,192);
  disk(g,276,'#32221d');
  paperLabel(g,n);
  g.restore();
  map.needsUpdate=true;
}

// Centred on the spindle. The portable player uses the same printing plate.
export function paperLabel(g:Brush,n:number) {
  const code=labelFor(n);
  const ink=pigments[Math.max(0,'ABCDEFGHJK'.indexOf(code[0]))];
  const light='#ffedbe';
  disk(g,190,light);
  disk(g,183,ink);
  disk(g,175,light);
  disk(g,173,ink);
  disk(g,122,'#17070b35');
  disk(g,119,ink);
  g.textAlign='center';
  g.fillStyle=light;
  g.font='italic bold 54px Georgia,serif';
  g.fillText('Waypoint',0,-80,228);
  g.font='bold 12px sans-serif';
  g.fillText('S T E R E O   •   H I G H   F I D E L I T Y',0,-53,214);
  g.font='bold 30px monospace';
  g.fillText(code,-104,9,66);
  g.fillText('45',104,9,58);
  for(const d of [-1,1]){
    g.fillRect(d*103-31,-29,62,2);
    g.fillRect(d*103-31,26,62,2);
  }
  g.fillRect(-105,72,210,3);
  g.font='italic 900 44px Georgia,serif';g.fillText('W',0,123);
  g.font='bold 14px monospace';g.fillText('LINE  13',0,144);
}

export function indicator(map:T.CanvasTexture,stamp:string){
  const g:Brush=map.image.getContext('2d')!;
  const w=map.image.width,h=map.image.height;
  const field=g.createLinearGradient(0,0,0,h);
  for(const [i,v] of ['#0a0808','#393128','#1a1715','#100b09'].entries())field.addColorStop(i/3,v);
  g.fillStyle=field;
  g.fillRect(0,0,w,h);
  g.fillStyle='#fff0b6';
  g.textAlign='center';
  g.textBaseline='middle';
  g.font='bold 84px monospace';
  g.fillText(stamp,w*.5,h*.52,w-18);
  g.fillStyle='#00000099';g.fillRect(0,h/2,w,1.4);
  map.needsUpdate=true;
}

export function works(){
  return canvasTexture(640,512,(g,w,h)=>{
    const wash=g.createRadialGradient(320,360,18,320,360,409);
    wash.addColorStop(0,'#040506');wash.addColorStop(.55,'#14272a');wash.addColorStop(1,'#578783');
    g.fillStyle=wash;g.fillRect(0,0,w,h);
    for(let y=1;y<h;y+=8){
      g.fillStyle='#f6e1af32';g.fillRect(0,y,w,1);
      g.fillStyle='#05030573';g.fillRect(0,y+2,w,2);
    }
    for(const d of [-1,1]){
      const x=w/2+d*198;
      g.fillStyle='#080e10';g.fillRect(x-17,132,34,380);
      g.fillStyle='#544135';g.fillRect(x-11,138,22,380);
      g.fillStyle='#d9bc87';g.fillRect(x-9,142,3,365);
      g.fillStyle='#95744d';g.fillRect(x+8,142,3,365);
      g.fillStyle='#130b07';
      for(let y=152;y<516;y+=12)g.fillRect(x-3,y,8,6);
    }
    const gauge=g.createLinearGradient(0,0,w,0);
    ['#432620','#936f48','#ffeab4','#867052','#3c2219'].forEach((v,i)=>gauge.addColorStop(i/4,v));
    for(let i=0;i<3;i++){
      g.fillStyle=gauge;g.fillRect(62,372+i*13,520,3);
    }
  });
}
