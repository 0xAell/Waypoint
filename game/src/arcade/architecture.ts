import * as T from 'three';
import { canvasTexture } from '../core/builder';
import { Rng } from '../core/math';
import { Paint, beam, curve, gold, brass, half, star, type XYZ, PI } from '../inside/art';
import { garden } from './conservatory';
import { onCurve, span } from './course';
import { benchX, benchZ, hasSeat } from './rest';

const black='#171723', timber='#59352e', iron='#193337', amber='#ffd579';
const colours=['#593243','#184348','#483556','#21405c','#813a32','#2d4c3f'];
const gilding='#d9b37b';

/** The same impressed tile is laid right through the joins. Gold lines
 * that cross a bay end exactly on a pixel boundary on the next plate. */
function tiles(g:CanvasRenderingContext2D,w:number,h:number){
  const rng=new Rng(741);
  g.fillStyle='#1b1417';
  g.fillRect(0,0,w,h);
  const s=w/20;
  for(let i=0;i<20;i++)for(let j=0;j<40;j++){
    const x=i*s,y=j*s;
    const stone=i<5||i>14;
    g.fillStyle=stone?rng.pick(['#3a373c','#4a4042','#463942','#494143','#43393c']):rng.pick(['#512435','#4e2432','#522534','#522736']);
    g.fillRect(x+.5,y+.5,s-.9,s-.9);
    if(stone){
      g.strokeStyle='#ba9e7650';
      g.strokeRect(x+2,y+2,s-4,s-4);
      g.fillStyle='#c29c67';
      g.beginPath();g.moveTo(x-2,y);g.lineTo(x,y-2);g.lineTo(x+2,y);g.lineTo(x,y+2);g.fill();
    }
  }
  for(let i=0;i<23000;i++){
    g.fillStyle=i%2?'#fff9bd14':'#19040d19';
    g.fillRect(rng.next()*w,rng.next()*h,rng.range(.2,2),rng.range(.7,2.3));
  }
  function ornament(x:number,y:number,r:number,stroke:string){
    g.save();g.translate(x,y);
    g.strokeStyle=stroke;g.lineWidth=1.35;
    for(let a=0;a<8;a++){
      g.beginPath();
      g.moveTo(0,0);
      g.quadraticCurveTo(-r*.25,r*.42,0,r);
      g.quadraticCurveTo(r*.25,r*.42,0,0);
      g.stroke();
      g.rotate(Math.PI/4);
    }
    g.restore();
  }
  for(const side of [1,-1]){
    const c=w/2+s*side*5;
    for(const f of [0,.14,.78,.98]){
      g.fillStyle=f===0?'#efcf90':'#c4a071';
      g.fillRect(c-f*side*s,0,f===.14?3:1,h);
    }
    for(let j=0;j<40;j++)ornament(c-.47*side*s,(j+.5)*s,s*.32,'#d2955faa');
  }
  for(let j=0;j<5;j++){
    const y=s*(j*8+4);
    ornament(w/2,y,s*3.35,'#d6a26f75');
    ornament(w/2,y,s*2.32,'#d6a26f93');
    for(const r of [2.9,3,1.2,1.17]){
      g.lineWidth=1.4;g.strokeStyle='#e7b478ac';
      g.beginPath();g.arc(w/2,y,r*s,0,PI*2);g.stroke();
    }
    for(const side of [1,-1])for(const up of [1,-1])
      ornament(w/2+3*side*s,y+3*up*s,s*.75,'#ecad75a5');
  }
  // Pool the light under alternating pendant and floor lanterns.
  for(const y of [0,h/2,h]){
    const light=g.createRadialGradient(w/2,y,0,w/2,y,w*.57);
    light.addColorStop(0,'#ffb75d5a');light.addColorStop(.52,'#ff8a3828');light.addColorStop(1,'#24091000');
    g.fillStyle=light;g.fillRect(0,0,w,h);
  }
  for(const right of [0,1]){
    const shade=g.createLinearGradient(w*right,0,w*(right?.72:.28),0);
    shade.addColorStop(0,'#150916ce');shade.addColorStop(1,'#0f121500');
    g.fillStyle=shade;g.fillRect(0,0,w,h);
  }
}

function lamp(p:Paint,at:XYZ,h:number){
  const [x,y,z]=at;
  p.b.cyl(.028,.021,h,brass,[x,y+h*.5,z]);
  p.b.cyl(.073,.261,.13,iron,[x,y-.06,z],undefined,8);
  p.b.cyl(.267,.267,.024,gilding,[x,y-.127,z],undefined,8);
  p.l.cyl(.192,.139,.358,'#ffcf80',[x,y-.31,z],undefined,8,2.65);
  p.b.cyl(.182,.099,.078,iron,[x,y-.504,z],undefined,8);
  p.b.ball(.055,gold,[x,y-.574,z],[.7,1.6,.7],8);
  for(let k=0;k<6;k++){
    const a=PI*k/3;
    p.b.box(.018,.386,.018,timber,[x+.173*Math.sin(a),y-.30,z+.173*Math.cos(a)]);
  }
}

/** Reused metalwork. The edge facing the player has a brass inlay,
 * while the two shoulders recede into blue-green enamel. */
function arch(p:Paint,z:number){
  const R=2.68,H=3.42;
  for(const d of [-1,1]){
    const x=d*R;
    p.b.box(.322,3.62,.359,black,[x,1.76,z]);
    p.b.box(.268,3.32,.428,iron,[x,1.71,z]);
    for(const side of [-1,1]){
      p.b.cyl(.039,.056,3.32,brass,[x-.165*d,1.71,z+side*.16],undefined,8);
      p.b.cyl(.068,.083,.43,iron,[x-.165*d,.34,z+side*.16],undefined,8);
    }
    for(const [h,w,t,c] of [[.1,.557,.195,black],[.221,.50,.055,brass],[.49,.425,.39,iron],[.71,.461,.06,brass],[2.85,.415,.109,brass],[3.16,.476,.48,timber],[3.43,.669,.083,brass]] as const)
      p.b.box(w,t,w,c,[x,h,z]);
    for(const end of [-1,1]){
      beam(p.b,[x,2.84,z],[x,3.78,z+1.45*end],.071,iron);
      beam(p.b,[x,3.09,z],[x,3.82,z+1.14*end],.026,brass);
    }
    star(p.l,[x,3.191,z+.255],.16,amber,1.33);
    p.b.box(.064,.55,.09,brass,[x,1.41,z+.203]);
    p.l.box(.041,.45,.04,amber,[x,1.41,z+.248],undefined,1.35);
    lamp(p,[x-d*.36,3.19,z+.21],.28);
    p.b.cyl(.066,.066,1.3,iron,[x,4.14,z]);
    p.b.ball(.134,gold,[x,4.91,z],[.71,1.325,.71],8);
  }
  for(const [r,t,h,c] of [[R,.144,H,black],[R-.112,.065,H,brass],[R-.214,.072,H,iron],[R-.315,.022,H,brass]] as const){
    p.b.torus(r,t,c,[0,h,z],undefined,PI);
  }
  for(let i=0;i<23;i++){
    const a=(i+.5)/23*PI;
    const x=(R-.213)*Math.cos(a),y=H+(R-.213)*Math.sin(a);
    p.l.ball(.039,amber,[x,y,z+.098],1,6,2.7);
    p.b.box(.034,.384,.095,brass,[x,y,z],[0,0,a+half]);
  }
  p.b.torus(.286,.027,brass,[0,5.42,z]);
  star(p.l,[0,5.43,z+.021],.219,'#fff0ae',2.27);
  lamp(p,[0,4.74,z],1.02);
  return p;
}

// The long members share the floor's stations. A plain box would draw a
// straight chord between the ends and come loose from the uprights.
const divisions = 36;
function girder(p: Paint, width: number, height: number, colour: string, at: XYZ, rot?: XYZ) {
  p.b.add(new T.BoxGeometry(width,height,span,1,1,divisions),colour,at,rot);
}

function curveDeck(group: T.Group, k: number) {
  if (!k) return group;
  for (const piece of group.children) {
    if (!(piece instanceof T.Mesh)) continue;
    const g = piece.geometry;
    const p = g.getAttribute('position'), n = g.getAttribute('normal');
    for (let i=0; i<p.count; i++) {
      const right=p.getX(i);
      const {x,z,yaw}=onCurve(k,right,p.getZ(i));
      const c=Math.cos(yaw),s=Math.sin(yaw);
      p.setXYZ(i,x,p.getY(i),z);
      const nx=n.getX(i), nz=n.getZ(i)/(1-k*right), ny=n.getY(i);
      const length=Math.hypot(nx,ny,nz) || 1;
      n.setXYZ(i,(nx*c+nz*s)/length,ny/length,(nz*c-nx*s)/length);
    }
    g.computeBoundingSphere();
  }
  return group;
}

function rail(p:Paint,x:number) {
  for(const h of [.18,.76,.94]){
    girder(p,.112,.078,h===.94?brass:iron,[x,h,0]);
    girder(p,.075,.026,black,[x,h-.039,0]);
  }
  for(let i=0;i<36;i++){
    const z=i/3-6;
    p.b.box(.048,.78,.048,iron,[x,.535,z]);
    if(i%3===0) {
      p.b.cyl(.084,.089,.94,iron,[x,.545,z],undefined,8);
      p.b.cyl(.097,.079,.065,brass,[x,.938,z],undefined,8);
      p.b.ball(.071,brass,[x,1.048,z],1,7);
    } else p.b.box(.074,.137,.137,brass,[x,.49,z],[PI/4,0,0]);
  }
}
export const vitrines=[-2.41,1.767,-1.6] as XYZ;
export const tilt=.981;

function shelf(p:Paint,random:Rng,z:number,palette:string){
  const b=p.b;
  b.box(.32,3.54,2.438,palette,[-2.861,1.733,z]);
  for(const y of [.2,.81,1.44,2.15,2.84,3.56]){
    b.box(.53,.078,2.49,timber,[-2.65,y,z]);
    b.box(.02,.015,2.49,brass,[-2.38,y+.025,z]);
    if(y>3)continue;
    let u=-1.14;
    while(u<1.02){
      const size=random.range(.074,.175);
      const h=random.range(.237,.485);
      const x=-2.54+random.range(-.041,.043);
      b.box(.213,h,size,random.pick([...colours,'#bb8156','#95554b']),[x,y+.039+h/2,z+u+size*.5]);
      for(const where of [.26,.88]){
        b.box(.017,.02,size*.948,gilding,[x+.104,y+.039+h*where,z+u+size*.5]);
      }
      u+=size+.008;
    }
  }
  for(const d of [1,-1]){
    b.box(.48,3.7,.14,timber,[-2.65,1.805,z+d*1.245]);
    b.box(.036,3.538,.024,brass,[-2.399,1.82,z+d*1.233]);
  }
}

function bench(p:Paint,side:number,z:number,colour:string) {
  const x=side*benchX;
  p.b.box(.586,.142,1.94,timber,[x,.377,z]);
  p.b.box(.61,.16,1.986,colour,[x,.511,z]);
  p.b.box(.14,.597,2.02,colour,[x+.261*side,.808,z],[0,0,-.11*side]);
  for(const y of [.463,1.098])
    p.b.box(.172,.035,2.064,brass,[x+(y>.8?.25:-.221)*side,y,z]);
  for(const d of [-1,1]){
    p.b.box(.48,.459,.112,iron,[x,.24,z+d*.847]);
    p.b.cyl(.035,.046,.56,brass,[x-.192*side,.464,z+d*.97]);
    p.b.box(.6,.046,.09,brass,[x,.75,z+d*.967]);
  }
  for(let n=-3;n<=3;n++)p.b.ball(.025,brass,[x+.165*side,.853,z+n*.257],1,5);
}

export const paving = () => canvasTexture(512,1024,tiles);
export function frame(k: number, tile: T.Texture) {
  const p=new Paint();
  girder(p,5.91,.312,'#2f2130',[0,-.163,0]);
  for(const d of [-1,1]){
    girder(p,.169,.249,iron,[d*2.82,.04,0]);
    girder(p,.21,.054,brass,[d*2.82,.179,0]);
    girder(p,.149,.231,iron,[d*2.675,3.726,0]);
    girder(p,.22,.047,brass,[d*2.675,3.798,0]);
    rail(p,2.722*d);
    girder(p,.017,.006,gilding,[1.475*d,.006,0]);
  }
  // Two vaults in each section. Never draw the far edge twice.
  arch(p,-6);arch(p,0);
  const floor=new T.Mesh(new T.PlaneGeometry(5.64,span,1,divisions).rotateX(-half),
    new T.MeshStandardMaterial({map:tile,roughness:.46,metalness:.055}));
  p.group.add(floor);
  return curveDeck(p.finish(),k);
}

export function fittings(id:number,k:number) {
  const rigid=new Paint();
  const p=new Paint();
  const rng=new Rng(id*3189+197);
  const colour=colours[id%colours.length];
  const c=new T.Group();
  // Glazed, brass-bordered poster case facing in from the left. Lugs
  // attach to a timber pedestal, leaving a full 3 m of walking space.
  const poster=new Paint();
  for(const [w,h,d,z,k] of [[2.39,1.782,.139,-.11,black],[2.354,1.735,.087,-.052,brass],[2.263,1.656,.044,-.012,colour],[2.197,1.585,.026,.007,gilding]] as const){
    poster.b.box(w,h,d,k,[0,0,z]);
  }
  for(const d of [-1,1]){
    poster.b.box(.117,1.057,.113,timber,[d*.735,-1.294,-.072]);
    poster.b.box(.153,.079,.141,brass,[d*.735,-.947,-.072]);
    poster.b.box(.233,.171,.23,black,[d*.735,-1.717,-.072]);
  }
  poster.b.box(1.92,.071,.198,brass,[0,.93,.103]);
  poster.l.box(1.81,.054,.143,amber,[0,.899,.122],undefined,2.22);
  // Bind each solid object once to its tangent. The curved pavement
  // must never bow a record, a window in a frame, or the books in a row.
  const install = (part: Paint, x: number, y: number, z: number, turn=0) => {
    const at=onCurve(k,x,z);
    if(!part.b.empty)rigid.b.merge(part.b,[at.x,y,at.z],turn+at.yaw);
    if(!part.l.empty)rigid.l.merge(part.l,[at.x,y,at.z],turn+at.yaw);
  };
  install(poster,...vitrines,tilt);
  const furniture=new Paint();
  if (!hasSeat(id,-1)) shelf(furniture,rng,0,colour);
  for (const side of [-1,1]) if (hasSeat(id,side)) bench(furniture,side,0,colour);
  install(furniture,0,0,benchZ);
  const pot = (x:number,z:number) => {
    const leaves=new Paint();
    garden(leaves,0,0,rng);
    install(leaves,x,0,z);
  };
  if(id%3!==2)pot(2.29,-.94);
  pot(-2.31,5.31);
  pot(-2.28,-4.55);
  c.add(rigid.finish());
  if(id===1||id===4){
    // Promenade through a glass winter garden.
    for(let i=0;i<14;i++){
      const a=(i+.5)*PI/14;
      const r=2.697;
      girder(p,.056,.081,iron,[r*Math.cos(a),3.42+r*Math.sin(a),0],[0,0,a]);
    }
    const glass=new T.Mesh(new T.CylinderGeometry(2.713,2.713,span,28,divisions,true,-half,PI).rotateX(-half).translate(0,3.42,0),
      new T.MeshBasicMaterial({color:'#4aaedd',side:T.DoubleSide,transparent:true,opacity:.129,depthWrite:false}));
    p.group.add(glass);
  }
  for(let k=-1;k<=0;k++){
    const side=id%2===0?1:-1;
    const pts:XYZ[]=[];
    for(let j=0;j<=14;j++){
      const u=j/14;
      const y=3.85-.742*Math.sin(Math.PI*u);
      const x=side*(1.99-.15*Math.sin(PI*u));
      const z=6*(k+u);
      pts.push([x,y,z]);
      if(j>0&&j<14) p.l.ball(.047,j%3?'#ffdf98':'#ffc773',[x,y-.065,z],[1,1.5,1],6,2.4);
    }
    curve(p.b,pts,.014,black);
  }
  c.add(curveDeck(p.finish(),k));
  return c;
}
