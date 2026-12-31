import * as T from 'three';
import { Builder, canvasTexture } from '../../core/builder';
import { lerp } from '../../core/math';
import type { AlbumFrame } from '../types';
import { Changer, arm } from './changer';
import { labelFor } from './codes';
import { grooves, printLabel, indicator, works } from './platen';

const pi=Math.PI, across:[number,number,number]=[pi*.5,0,0];
const silver='#ffe7b6', bronze='#b17144', black='#241915', gilt='#e0a455';
export const spindle={x:-.008,y:1.073,z:-.061};
const centre=1.009, radius=.247, low=.925;
const edge=Math.asin((centre-low)/radius);

// One opening through the lit fascia, walnut casting and inner glazing.
// The bottom chord sits below the last groove and above the nameplate.
export function aperture(){
  const rim=new T.Shape();
  rim.absarc(0,centre,radius,-edge,pi+edge,false);
  rim.closePath();
  return rim;
}
export function facePlate(w:number,h:number){
  const shape=new T.Shape();
  shape.moveTo(-w*.5,0);shape.lineTo(-w*.5,h);shape.lineTo(w*.5,h);shape.lineTo(w*.5,0);
  shape.closePath();
  shape.holes.push(aperture());
  const plate=new T.ShapeGeometry(shape,38);
  const uv=plate.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setXY(i,.5+uv.getX(i)/w,uv.getY(i)/h);
  return plate.translate(0,-h*.5,0);
}
const ceramic=(map:T.Texture)=>new T.MeshBasicMaterial({map,toneMapped:false,fog:false});

function glazed(){
  // Two broad highlights slide very slightly across the domed pane.
  const glass=new T.Mesh(new T.ShapeGeometry(aperture(),42),new T.ShaderMaterial({
    transparent:true,depthWrite:false,toneMapped:false,
    vertexShader:`
      varying vec2 panel;
      varying vec3 view;
      void main(){
        panel = vec2(position.x,position.y-1.009) / .247;
        vec3 eye = cameraPosition-modelMatrix[3].xyz;
        view = vec3(dot(eye,modelMatrix[0].xyz),dot(eye,modelMatrix[1].xyz),dot(eye,modelMatrix[2].xyz))-position;
        gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 panel;
      varying vec3 view;
      void main(){
        vec3 dir = normalize(view);
        float r = length(panel);
        float arc = panel.x-.52*panel.y+.24*dir.x+.33*panel.y*panel.y;
        float shade=1.-smoothstep(.20,.94,max(.0,dir.z));
        float soft = 1.-smoothstep(.14,.31,abs(arc+.8));
        float fine = 1.-smoothstep(.02,.048,abs(arc+.43));
        float n = smoothstep(.08,.55,panel.y+.14*dir.y);
        float edge = smoothstep(.85,1.,r);
        gl_FragColor=vec4(mix(vec3(.43,.68,.83),vec3(1.,.89,.66),edge+.2*soft),
           .011+.046*shade+.058*edge+(.099*soft+.046*fine)*n);
        #include <colorspace_fragment>
      }`,
  }));
  glass.position.z=.005;
  glass.name='Curved display glass';
  return glass;
}

function cradle(){
  const rack=new Builder('indexed');
  for(const d of [-1,1]){
    const x=d*.108;
    rack.box(.018,.112,.018,black,[x,-.123,-.017]);
    rack.box(.011,.132,.011,bronze,[x,-.133,-.006]);
    rack.box(.027,.014,.033,gilt,[x,-.104,-.003],[0,0,d*.71]);
    rack.cyl(.013,.013,.011,silver,[x,-.102,.009],across,22);
    rack.cyl(.008,.008,.011,'#823221',[x,-.102,.01],across,20);
    rack.box(.011,.002,.002,gilt,[x,-.102,.016],[0,0,.62*d]);
  }
  return rack;
}

function turntable(fixed:Builder){
  const {x,y,z}=spindle;
  // Each land has its own radius and depth. In particular the nickel
  // rim and the felt must never present coplanar discs during a change.
  fixed.cyl(.157,.157,.012,black,[x,y,z-.016],across,76);
  const ring=(inner:number,outer:number,depth:number,ink:string)=>
    fixed.add(new T.RingGeometry(inner,outer,76),ink,[x,y,z-depth]);
  ring(.149,.154,.007,silver);
  ring(.152,.154,.006,bronze);
  ring(.139,.149,.0075,'#986d44');
  ring(.013,.137,.008,'#233034');
  for(let i=0;i<12;i++)ring(.066+.0059*i,.067+.0059*i,.0072,i%4===0?'#946740':'#344246');
  ring(.04,.061,.006,bronze);
  ring(.04,.043,.005,gilt);
  ring(.023,.039,.006,black);
  ring(.014,.022,.007,silver);
  for(let j=0;j<10;j++){
    const phi=j*pi/5;
    const a=x+.052*Math.cos(phi),b=y+.052*Math.sin(phi);
    fixed.cyl(.006,.006,.004,black,[a,b,z-.005],across,12);
    fixed.cyl(.004,.004,.003,silver,[a,b,z-.004],across,12);
    fixed.box(.005,.001,.001,black,[a,b,z-.002],[0,0,phi+.35]);
  }
}

function pickup(){
  // Local X follows the centreline from pivot to stylus. The two bends
  // in the chrome tube meet above the little red ceramic cartridge.
  const link=new Builder('indexed');
  const path=[[0,0],[.073,.013],[.107,.003],[.124,0]];
  for(let i=1;i<path.length;i++){
    const [x,y]=path[i-1],[u,v]=path[i],a=Math.atan2(v-y,u-x);
    for(const [r,z,ink] of [[.007,0,bronze],[.0056,.003,silver],[.0015,.008,'#fffbe4']] as const){
      link.cyl(r,r,Math.hypot(u-x,v-y)+.005,ink,[(x+u)/2,(y+v)/2,z],[0,0,a-pi*.5],12);
    }
    link.ball(.0075,gilt,[u,v,.001],1,10);
  }
  link.box(.049,.021,.016,black,[.113,.002,-.005],[0,0,-.166]);
  link.box(.036,.025,.014,gilt,[.117,.001,.001],[0,0,-.166]);
  link.box(.031,.022,.005,silver,[.117,.001,.009],[0,0,-.166]);
  for(let i=0;i<3;i++)link.box(.002,.016,.002,bronze,[.108+i*.006,.002-i*.001,.012],[0,0,-.166]);
  link.box(.012,.028,.019,'#c93320',[.131,-.001,-.004],[0,0,-.166]);
  link.cyl(.003,.0005,.015,'#fff5ce',[arm.length,0,-.0185],across,10);
  link.cyl(.016,.016,.024,bronze,[0,0,.007],across,22);
  link.cyl(.013,.013,.022,silver,[0,0,.012],across,22);
  link.box(.018,.002,.003,black,[0,0,.024],[0,0,1.22]);
  return link;
}

/** The travel clips, the spindle and the pickup are separate moving
 * pieces behind the same window. The entire disc leaves by the lower
 * slot on a change. A label is only reprinted down in the magazine. */
export class Deck {
  readonly state=new Changer();
  readonly root=new T.Group();
  readonly arm:T.Mesh;
  readonly vinyl:T.Mesh;
  readonly label:T.Mesh;
  private readonly carriage=new T.Group();
  private readonly pin:T.Mesh;
  private readonly tracks=grooves();
  private readonly bed=works();
  private readonly paper=canvasTexture(384,384,()=>{});
  private readonly display=canvasTexture(152,100,()=>{});
  // Lend these canvases to the enlarged view. No extra texture or readback.
  get cut(): HTMLCanvasElement { return this.tracks.image; }
  get labelArt(): HTMLCanvasElement { return this.paper.image; }
  private printed=-1;
  private stamp='';
  private readonly bezel:T.MeshBasicMaterial;
  constructor(){
    const cast=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false,fog:false});
    this.root.name='Vertical record changer';
    const {x,y,z}=spindle;
    const lamp=new T.Mesh(new T.PlaneGeometry(.59,.475),ceramic(this.bed));
    lamp.position.set(0,centre,-.142);
    const fixed=new Builder('indexed');
    turntable(fixed);
    fixed.cyl(.027,.027,.092,black,[x+arm.x,y+arm.y,-.092],across,26);
    fixed.cyl(.024,.024,.018,gilt,[x+arm.x,y+arm.y,-.045],across,26);
    for(const side of [-1,1]){
      fixed.cyl(.008,.008,.006,silver,[side*.21,centre-.046,-.028],across,14);
      fixed.cyl(.004,.004,.007,bronze,[side*.21,centre-.046,-.027],across,14);
    }
    // The stamped arch lining and a small enamel code drum.
    const arc=new T.EllipseCurve(0,centre,radius-.002,radius-.002,-edge,pi+edge);
    const path=new T.CatmullRomCurve3(arc.getPoints(72).map(p=>new T.Vector3(p.x,p.y,.008)));
    fixed.add(new T.TubeGeometry(path,72,.006,7,false),gilt);
    fixed.box(.47,.01,.009,bronze,[0,low,.006]);
    fixed.box(.45,.002,.009,silver,[0,low+.003,.007]);
    fixed.box(.081,.062,.022,black,[-.178,1.053,-.014]);
    fixed.box(.078,.06,.015,silver,[-.178,1.053,-.009]);
    fixed.box(.074,.054,.012,bronze,[-.178,1.053,-.006]);
    this.bezel=ceramic(this.display);
    const tag=new T.Mesh(new T.PlaneGeometry(.067,.044),this.bezel);
    tag.position.set(-.178,1.053,.001);
    this.root.add(lamp,fixed.mesh(cast,false),tag,glazed());

    const lock=new Builder('indexed');
    lock.cyl(.018,.018,.026,black,[0,0,-.011],across,28);
    lock.cyl(.015,.015,.018,gilt,[0,0,-.001],across,28);
    lock.cyl(.012,.012,.012,silver,[0,0,.004],across,28);
    lock.ball(.007,black,[0,0,.009],[1,1,.76],15);
    lock.ball(.003,silver,[-.002,.002,.013],[1,1,.45],12);
    this.pin=lock.mesh(cast,false);
    this.pin.name='Centre catch';
    this.pin.position.set(x,y,z+.004);
    this.arm=pickup().mesh(cast,false);
    this.arm.name='Chrome pickup';
    this.arm.rotation.order='ZYX';
    this.arm.position.set(x+arm.x,y+arm.y,z+.026);
    this.root.add(this.arm,this.pin);

    this.vinyl=new T.Mesh(new T.CircleGeometry(.148,74),ceramic(this.tracks));
    this.label=new T.Mesh(new T.CircleGeometry(.055,56),ceramic(this.paper));
    this.label.position.z=.0009;
    this.label.name='Pressed label';
    this.vinyl.name='Groove band';
    this.carriage.add(this.vinyl,this.label,cradle().mesh(cast,false));
    this.carriage.position.set(x,y,z);
    this.root.add(this.carriage);
  }
  step(dt:number,frame:AlbumFrame|null,request:number,reduced:boolean,cue?:number){
    const c=this.state;
    c.step(dt,frame,request,reduced,cue);
    const height=c.carriage;
    this.carriage.position.y=spindle.y-.368*(1-height);
    this.carriage.visible=c.number>0&&height>.002;
    this.pin.position.z=lerp(-.119,spindle.z+.004,c.pin);
    this.arm.rotation.set(0,-.112*c.lift,c.angle,'ZYX');
    this.label.rotation.z=c.spin;
    if(c.number>0 && c.number!==this.printed){
      printLabel(this.paper,c.number);
      this.printed=c.number;
    }
    const stamp=cue!==undefined ?
      Math.floor(cue/60)+':'+String(Math.floor(cue%60)).padStart(2,'0') : c.number>0 ? labelFor(c.number) : '–';
    if(this.stamp!==stamp){
      this.stamp=stamp;
      indicator(this.display,stamp);
      this.bezel.color.set(cue!==undefined?'#ffdf95':'#ffffff');
    }
  }
  // The cabinet collects materials and geometry once. Only these maps
  // are owned by the changer itself.
  dispose(){
    for(const map of [this.tracks,this.bed,this.paper,this.display])map.dispose();
  }
}
