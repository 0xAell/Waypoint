import * as T from 'three';
import { Builder, canvasTexture, enamel } from '../../core/builder';
import { plate } from '../../core/joinery';
import { smooth } from '../../core/math';
import type { Duty } from '../../manhattan/duty';

type Signal='ready'|'called'|'open'|'closing';
type Pen=CanvasRenderingContext2D;
const w=1600,h=172,scale=.00091;
const dial=['#241f1c','#dfac6a','#26221e','#ffe9b4'];

/** Black hands over a milk glass dial, set from the same service clock
 * as March's wristwatch. The minute hand takes a step with the relay. */
function timepiece(g:Pen,minute:number) {
  g.save();
  g.translate(90,86);
  for(let i=0;i<4;i++){
    g.fillStyle=dial[i];g.beginPath();g.arc(0,0,[74,72,68,63][i],0,2*Math.PI);g.fill();
  }
  g.fillStyle='#352720';
  for(let i=0;i<60;i++){
    if(i%5===0)g.fillRect(-1.9,-60,3.8,10);
    else g.fillRect(-.74,-60,1.48,4);
    g.rotate(Math.PI/30);
  }
  g.font='bold 18px Arial, sans-serif';
  g.fillText('12',0,-39);g.fillText('6',0,41);g.fillText('3',41,1);g.fillText('9',-41,1);
  for(const [ticks,length,width] of [[720,34,7],[60,53,4.8]]){
    g.save();g.rotate(minute*Math.PI*2/ticks);
    g.fillRect(-width/2,-length,width,length+8);
    g.restore();
  }
  g.fillStyle='#963523';g.beginPath();g.arc(0,0,5.4,0,2*Math.PI);g.fill();
  g.restore();
}

function title(g:Pen,name:string,top:number) {
  const shade=g.createLinearGradient(0,top,0,top+h);
  shade.addColorStop(0,'#060806');shade.addColorStop(.3,'#1a2925');
  shade.addColorStop(.55,'#1b2d2a');shade.addColorStop(.83,'#101b19');shade.addColorStop(1,'#070a09');
  g.fillStyle=shade;g.fillRect(330,top,923,h);
  g.fillStyle='#fff1cb';
  g.font='bold 117px "Barlow Condensed", "Arial Narrow", sans-serif';
  g.fillText(name.toUpperCase(),791,top+87,862);
  g.fillStyle='#120e0b24';
  for(let y=3;y<h;y+=4)g.fillRect(330,top+y,923,1);
}

function lamp(g:Pen,state:Signal) {
  const lit=state!=='ready';
  const [color,ink,small,big]=state==='open'?['#103d34','#afffe1','WATCH YOUR','STEP']:
    state==='closing'?['#532f16','#ffda83','DOORS','CLOSING']:
    lit?['#8a1913','#ffe5b2','STOP','REQUESTED']:
        ['#241615','#b58660','FRONT','EXIT  →'];
  g.fillStyle=color;g.fillRect(1257,8,337,156);
  g.fillStyle=ink;
  g.shadowColor=ink;g.shadowBlur=lit?9:0;
  g.font='bold 60px "Barlow Condensed", Arial, sans-serif';
  g.fillText(small,1424,52,271);
  g.font='bold 74px "Barlow Condensed", Arial, sans-serif';
  g.fillText(big,1424,118,281);
  g.shadowBlur=0;
  g.fillStyle='#04090724';
  for(let x=1260;x<1590;x+=5)g.fillRect(x,9,2,155);
}

// Three windows share one map and one draw. Only the centre strip
// travels over the two rollers. No uploads between stops as it moves.
function windows(){
  const geom=new T.BufferGeometry(),positions=[],uv=[],tris=[];
  for(const [x,width] of [[11,304],[340,903],[1270,307]]){
    const start=positions.length/3;
    for(const y of [17,155])for(const i of [x,x+width]){
      positions.push((i-w/2)*scale,(h/2-y)*scale,.037);
      uv.push(i/w,1-y/(2*h));
    }
    tris.push(start,start+2,start+1,start+1,start+2,start+3);
  }
  geom.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geom.setIndex(tris);
  return geom;
}

function housing(){
  const b=new Builder('indexed');
  const black='#131714', gold='#bd8c57',bronze='#704929';
  const end:[number,number,number]=[Math.PI/2,0,0];
  plate(b,1.504,.178,.079,.034,'#311e15',[0,0,-.019]);
  plate(b,1.493,.172,.021,.031,gold,[0,0,.017]);
  plate(b,1.484,.163,.015,.026,'#122421',[0,0,.025]);
  for(const [x,width] of [[11,304],[340,903],[1270,307]]){
    const centre=(x+width/2-w/2)*scale;
    plate(b,width*scale+.013,.14,.009,.013,bronze,[centre,0,.032]);
    plate(b,width*scale+.008,.135,.006,.009,black,[centre,0,.033]);
    for(const sign of [-1,1])b.box(width*scale,.002,.003,gold,[centre,sign*.067,.037]);
  }
  for(const k of [-1,1]){
    // L brackets tied back to the body behind the sign.
    b.box(.066,.118,.138,black,[.547*k,0,-.107]);
    b.box(.093,.149,.025,bronze,[.547*k,0,-.16]);
    b.box(1.36,.002,.003,gold,[0,k*.076,.033]);
    for(const x of [-.735,-.431,.416,.727]){
      b.cyl(.0045,.005,.003,gold,[x,k*.048,.034],end,10);
      b.box(.005,.0013,.0006,black,[x,k*.048,.0357],[0,0,k*.66]);
    }
  }
  return b.geometry();
}

export class StopBlind {
  readonly root=new T.Group();
  private readonly face=canvasTexture(w,2*h,()=>{});
  private readonly stock=windows();
  private readonly surround=housing();
  private readonly print=new T.MeshBasicMaterial({map:this.face,toneMapped:false});
  signal:Signal='ready';
  service='';
  name='';
  private previous='';
  minute=-1;
  roll=1;
  constructor(parent:T.Group){
    this.root.name='Stop blind and driver clock';
    this.root.position.set(.037,2.583,-5.277);
    this.root.rotation.x=.156;
    this.root.add(new T.Mesh(this.surround,enamel),new T.Mesh(this.stock,this.print));
    parent.add(this.root);
  }

  private paint(){
    const g=(this.face.image as HTMLCanvasElement).getContext('2d')!;
    g.textAlign='center';g.textBaseline='middle';
    g.fillStyle='#14221e';g.fillRect(0,0,w,h*2);
    g.font='bold 89px "Barlow Condensed", Arial, sans-serif';
    g.fillStyle='#ffd895';g.fillText(this.service,237,87,129);
    timepiece(g,this.minute);
    title(g,this.previous,0);
    title(g,this.name,h);
    lamp(g,this.signal);
    this.face.needsUpdate=true;
  }

  update(d:Duty,dt:number,reduced:boolean){
    const doors=d.model.stepwells;
    const signal:Signal=d.bus.locked && doors.frontTarget && doors.front>=.99?'open':
      doors.front>0&&!doors.frontTarget?'closing':
      d.relief.exitRequested||d.requested?'called':'ready';
    const name=d.status==='curb'?'Curb stop':d.runningTo.stop.name;
    const service=d.line.code;
    const minute=Math.floor(d.clock/60);
    const change=this.name!==name;
    if(change||this.service!==service||this.signal!==signal||this.minute!==minute){
      this.signal=signal;
      this.service=service;
      this.minute=minute;
      if(change){
        this.previous=this.name||name;
        this.roll=this.name?0:1;
        this.name=name;
      }
      this.paint();
    }
    if(change||this.roll<1){
      this.roll=reduced?1:Math.min(1,this.roll+dt/.62);
      const uv=this.stock.getAttribute('uv');
      const travel=smooth(0,1,this.roll)*.5;
      for(let i=4;i<8;i++)uv.setY(i,1-(i<6?17:155)/(2*h)-travel);
      uv.needsUpdate=true;
    }
  }
  dispose(){
    this.root.removeFromParent();
    this.stock.dispose();this.print.dispose();this.face.dispose();this.surround.dispose();
  }
}
