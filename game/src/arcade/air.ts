import * as T from 'three';
import { canvasTexture } from '../core/builder';
import { Paint, beam, halo, gold, PI, type XYZ } from '../inside/art';

const silk=[
  ['#752033','#b03432','#341e25'],
  ['#11373a','#2c6860','#172637'],
  ['#a34e26','#cc7b38','#432633'],
] as const;
const tape='#e2b16d';
function canopy(which:number) {
  const [pale,base,dark]=silk[which];
  const pattern=canvasTexture(768,384,(g,w,h)=>{
    const sw=w/8;
    g.fillStyle=base;
    g.fillRect(0,0,w,h);
    for(let i=0;i<8;i++){
      const x=i*sw;
      g.fillStyle=i%2?pale:base;
      g.fillRect(x,0,sw,h);
      const shade=g.createLinearGradient(x,0,x+sw,0);
      shade.addColorStop(0,'#160b1a55');
      shade.addColorStop(.26,'#ffc89822');
      shade.addColorStop(.71,'#592c3511');
      shade.addColorStop(1,'#00071255');
      g.fillStyle=shade;g.fillRect(x,0,sw,h);
      g.fillStyle=dark;g.beginPath();
      g.moveTo(x,109);g.lineTo(x+.5*sw,137);g.lineTo(x+sw,109);g.lineTo(x+sw,82);g.lineTo(x,82);
      g.fill();
      g.fillStyle=tape;g.beginPath();
      g.moveTo(x,81);g.lineTo(x+.5*sw,117);g.lineTo(x+sw,81);g.fill();
      // Gold scallops on the bottom of each panel.
      for(const offset of [11,0]){
        g.beginPath();g.moveTo(x,h);g.lineTo(x,233+offset);
        g.quadraticCurveTo(x+.04*sw,309+offset,x+sw*.5,337+offset);
        g.quadraticCurveTo(x+.96*sw,309+offset,x+sw,233+offset);
        g.lineTo(x+sw,h);
        g.fillStyle=offset?dark:tape;
        if(!offset){g.strokeStyle=tape;g.lineWidth=4;g.stroke();}
        else g.fill();
      }
      g.save();g.translate(x+sw*.5,211);
      g.fillStyle=tape;g.beginPath();
      for(let k=0;k<8;k++){
        const r=k%2?.27:1;g.lineTo(Math.sin(k*PI/4)*24*r,Math.cos(k*PI/4)*38*r);
      }
      g.fill();
      g.restore();
    }
    for(const y of [73,86,348]){
      g.fillStyle=dark;g.fillRect(0,y-2,w,9);
      g.fillStyle=tape;g.fillRect(0,y,w,5);
    }
    for(let i=0;i<8;i++){
      g.fillStyle='#6e3423';g.fillRect(i*sw-2,0,5,h);
      g.fillStyle='#f0c987';g.fillRect(i*sw,0,2,h);
    }
    g.save();g.translate(w/2,210);
    const plate=(rx:number,ry:number,colour:string)=>{
      g.fillStyle=colour;g.beginPath();g.ellipse(0,0,rx,ry,0,0,2*PI);g.fill();
    };
    plate(102,88,dark);plate(99,85,tape);plate(92,81,dark);plate(86,76,pale);
    g.fillStyle='#fff1b4';g.font='bold 112px Georgia,serif';g.textAlign='center';g.fillText('W',0,39,138);
    g.restore();
    const tint=g.createLinearGradient(0,1,0,h);
    tint.addColorStop(0,'#0b1a3355');
    tint.addColorStop(.7,'#e7773900');
    tint.addColorStop(1,'#ffb34a99');
    g.fillStyle=tint;g.fillRect(0,0,w,h);
  });
  pattern.wrapS=T.RepeatWrapping;
  pattern.repeat.set(2,1);
  return new T.MeshLambertMaterial({map:pattern,emissiveMap:pattern,emissive:'#ffb76b',emissiveIntensity:.26});
}

function gores(){
  const meridian=[
    [.437,1.07],[.51,1.31],[.691,1.54],[.969,1.865],[1.272,2.197],[1.556,2.617],[1.696,3.078],
    [1.744,3.535],[1.704,3.99],[1.562,4.425],[1.301,4.79],[.948,5.037],
    [.537,5.211],[.187,5.253],[0,5.276],
  ].map(([r,h])=>new T.Vector2(r,h));
  const g=new T.LatheGeometry(meridian,96);
  const p=g.getAttribute('position');
  for(let i=0;i<p.count;i++){
    const section=i%meridian.length;
    const gore=Math.floor(i/meridian.length)%6;
    const scale=1+.043*Math.sin(gore*PI/6)*Math.sin(section*PI/(meridian.length-1));
    p.setXYZ(i,p.getX(i)*scale,p.getY(i),p.getZ(i)*scale);
  }
  g.computeVertexNormals();
  return g;
}

let shape:T.LatheGeometry|undefined;
export function balloon(id:number){
  const p=new Paint(), b=p.b;
  p.group.name='Mail balloon · '+(id+1);
  const silk=new T.Mesh(shape??=gores(),canopy(id));
  silk.rotation.y=PI*.5;
  p.group.add(silk);
  for(let i=0;i<16;i++){
    const a=i*PI/8;
    const point=(r:number,y:number):XYZ=>[r*Math.sin(a),y,r*Math.cos(a)];
    beam(b,point(.512,1.314),point(.446,1.032),.018,'#b07b4b');
    if(!(i%2)){
      beam(b,point(.446,1.032),point(.407,.19),.014,'#3d2630');
      beam(b,point(.404,-.201),point(.433,.24),.025,'#53292b');
      b.ball(.068,'#a6532b',point(.422,-.015),[1,1.79,1],7);
    }
  }
  b.cyl(.414,.337,.5,'#694026',[0,0,0],undefined,16);
  for(let i=0;i<9;i++)b.cyl(.346+i*.0094,.346+i*.0094,.027,i%2?'#b0753a':'#915831',[0,-.2+i*.052,0],undefined,16);
  for(const [y,r,h] of [[-.256,.351,.043],[.241,.436,.063],[1.074,.465,.073],[1.283,.53,.036]]){
    b.cyl(r,r,h,'#34212b',[0,y,0],undefined,16);
    b.cyl(r+.006,r+.006,h*.38,tape,[0,y,0],undefined,16);
  }
  b.cyl(.18,.131,.085,'#854a34',[0,.352,0],undefined,12);
  p.l.ball(.219,'#ffd481',[0,.702,0],[.67,1.537,.66],9,3.45);
  halo(p.group,[0,.736,0],1.24,gold,.71);
  return p.finish();
}
