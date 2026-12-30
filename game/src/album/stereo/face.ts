import type { AlbumFrame } from '../types';

type Ink = CanvasRenderingContext2D;
const tau = 2 * Math.PI;

function plate(g: Ink, x: number, y: number, w: number, h: number, r: number, colour: string | CanvasGradient) {
  g.fillStyle = colour;
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.fill();
}
function disc(g: Ink, x: number, y: number, r: number, colour: string | CanvasGradient) {
  g.fillStyle = colour;
  g.beginPath();
  g.arc(x, y, r, 0, tau);
  g.fill();
}
function gradient(g: Ink, y: number, h: number, shades: string[]) {
  const paint = g.createLinearGradient(0, y, 0, y + h);
  shades.forEach((s,i) => paint.addColorStop(i / (shades.length - 1), s));
  return paint;
}
function letter(g: Ink, x: number, y: number, line: string, size: number, colour: string, wide = 400) {
  g.font = '600 ' + size + 'px "Overpass Mono",monospace';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = colour;
  g.fillText(line, x, y, wide);
}

function cone(g: Ink, x: number) {
  const centre = 179;
  disc(g,x,centre,142,'#101514');
  disc(g,x,centre,139,gradient(g,40,280,['#ccad75','#ffe9bb','#7b5832','#a0865c']));
  disc(g,x,centre,132,'#191a1d');
  const speaker = g.createRadialGradient(x-12,centre-18,10,x,centre,130);
  ['#131312','#423e37','#111012','#242525','#111112','#4f4841','#131412'].forEach((col,i) =>
    speaker.addColorStop(i / 6,col));
  disc(g,x,centre,126,speaker);
  disc(g,x,centre,47,'#151715');
  disc(g,x,centre,42,gradient(g,122,95,['#d2b579','#766146','#363530','#100f0f']));
  for (let i=-120; i<=120; i+=8) {
    const w = Math.sqrt(125**2 - i**2);
    g.fillStyle = '#161a1aab';
    g.fillRect(x - w, centre + i, w*2, 4);
    g.fillRect(x + i, centre - w, 2, w*2);
    g.fillStyle = '#fff7dd22';
    g.fillRect(x - w, centre + i, w*2, 1);
  }
  for (let i=0;i<4;i++) {
    const a = (i+.5)*tau/4;
    const u=x+135*Math.sin(a),v=centre+135*Math.cos(a);
    disc(g,u,v,4,'#493022');
    plate(g,u-3,v-1,6,2,1,'#cbac73');
  }
}
const width=1024, height=352;
function sheet(){
  const canvas=document.createElement('canvas');
  canvas.width=width;canvas.height=height;
  return canvas;
}
function cabinet() {
  const base=sheet();
  const g=base.getContext('2d')!;
  const edge=gradient(g,0,352,['#e5bf7b','#9b6842','#ebbc78','#5a412a']);
  const tin=gradient(g,0,352,['#444139','#2b342e','#192828','#303332','#181916']);
  plate(g,0,0,1024,352,20,'#291911');
  plate(g,3,3,1018,346,19,edge);
  plate(g,7,7,1010,338,15,tin);
  for(let i=0;i<320;i+=3) g.fillStyle='#ffffff05',g.fillRect(18,16+i,986,1);
  for (const x of [21,1003]) for(const y of [22,330]){
    disc(g,x,y,7,'#130f0c');
    disc(g,x,y,5,'#987c58');
    plate(g,x-3,y-1,6,2,1,'#413729');
  }
  cone(g,169);cone(g,855);
  plate(g,325,24,374,304,11,'#100f0b');
  plate(g,329,28,366,296,9,edge);
  plate(g,332,31,360,290,6,'#251d19');
  plate(g,343,43,338,61,5,gradient(g,43,61,['#8d4e2b','#fac97c','#ffd998','#d99d55']));
  for(let i=0;i<65;i++){
    const x=352+5*i;
    plate(g,x,45,1.5,i%4?6:13,0,'#492b14');
    if (!(i%8)) letter(g,x,69,String(88+i/3.2),12,'#46281f');
  }
  letter(g,512,90,'W A Y P O I N T   •   S T E R E O',15,'#472715');
  plate(g,344,117,336,151,12,'#0a0d0c');
  plate(g,350,123,324,139,10,gradient(g,123,139,['#81312b','#b4422a','#702923']));
  plate(g,357,130,310,67,7,'#f1dfb4');
  plate(g,359,170,306,7,0,'#af4128');
  plate(g,359,181,306,5,0,'#cf7c43');
  plate(g,377,151,270,84,39,'#110e0e');
  plate(g,380,154,264,78,38,'#3f3835');
  plate(g,384,158,256,70,36,'#1c1e1d');
  letter(g,512,246,'A   •   LINE 13   •   A',13,'#fcdfaa');
  for(let i=0;i<6;i++) {
    const x=347+56*i;
    plate(g,x,279,50,34,4,gradient(g,279,34,i===2?
      ['#ed7e51','#ad4025','#69271d']:['#e6cfaa','#b5aa95','#625441']));
    for(let l=0;l<4;l++)plate(g,x+2,300+3*l,46,1,0,'#2b2417a3');
    letter(g,x+25,291,['▸▸','▮▮','▶','■','◂◂','▲'][i],14,i===2?'#fff1c8':'#2b2218');
  }
  return base;
}

/** One dial texture is shared by the cab, every row and the open stereo.
 * Its only moving parts follow the actual transport, including a seek. */
export class StereoFace {
  readonly canvas=sheet();
  private readonly g=this.canvas.getContext('2d')!;
  private readonly base=cabinet();
  private tick='';
  paint(f:AlbumFrame|null, reduced:boolean) {
    const t=f?.time??0, n=f?.number??0;
    const tick=n+'-'+(reduced?Math.floor(t):Math.floor(t*12))+'-'+!!f?.paused;
    if(this.tick===tick) return false;
    this.tick=tick;
    const g=this.g;
    g.drawImage(this.base,0,0);
    letter(g,512,142,f?'Nº ' + String(n).padStart(3,'0')+'   /   '+f.destination.toUpperCase():'CITY SERVICE',16,'#261914',278);
    const x=352+320*(f?.progress??0);
    plate(g,x,43,3,36,1,'#b1231d');
    const live=f && !f.paused && !f.preview;
    for(const d of [-1,1]){
      const cx=512+d*91, cy=193;
      const fraction=d===1?(f?.progress??0):1-(f?.progress??0);
      const scale=18+15*Math.sqrt(fraction);
      disc(g,cx,cy,scale,'#673c23');
      disc(g,cx,cy,scale-2,'#1a1312');
      disc(g,cx,cy,19,'#eee0b7');
      disc(g,cx,cy,14,'#1f1918');
      for(let i=0;i<6;i++){
        const a=i*tau/6+(reduced?0:(t*3.7-d*0.46*t*fraction));
        disc(g,cx+13*Math.sin(a),cy+13*Math.cos(a),3.1,'#eee0b7');
      }
      disc(g,cx,cy,6,'#bb9363');
      const amp=live?(reduced?.54:(f.energy*(.88+.12*Math.sin(t*5+d)))):0;
      for(let i=0;i<13;i++)plate(g,464+7.5*i,187+d*6,6,8,1,
        i<amp*13?(i>9?'#ff835e':'#ffe199'):'#43433a');
    }
    return true;
  }
}
