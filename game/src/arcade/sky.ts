import * as T from 'three';
import { Rng, smooth, lerp } from '../core/math';
import { Paint, PI, beam, curve, gold, type XYZ, halo, blur } from '../inside/art';
import { rooftops } from './skyline';
import { Whale } from '../inside/pod';
import { wrap, span } from './itinerary';
import { arcadeX, centreX, entranceZ } from './entrance';
import { gallery, swingWidth } from './course';

const colours = [
  {zenith:'#070f25', haze:'#374966', band:'#517887', sun:'#f9deb0', fog:'#303f56'},
  {zenith:'#171f38', haze:'#c27861', band:'#c29263', sun:'#ffeabc', fog:'#875d57'},
  {zenith:'#091a22', haze:'#3a6465', band:'#739b87', sun:'#f0edda', fog:'#354e58'},
  {zenith:'#16162d', haze:'#855562', band:'#7b759c', sun:'#ffd4a8', fog:'#52404b'},
];
function sky() {
  // Direction only. The moon and the three ribbons remain far behind
  // the roofs, even while the walkway changes its local origin.
  const material = new T.ShaderMaterial({
    side:T.BackSide, depthWrite:false, fog:false,
    uniforms:{
      top:{value:new T.Color()}, haze:{value:new T.Color()}, band:{value:new T.Color()},
      lunar:{value:new T.Color()}, time:{value:0}
    },
    vertexShader:`
      varying vec3 v;
      void main(){
        v=position;
        vec4 clip=projectionMatrix*modelViewMatrix*vec4(position,1.);
        gl_Position=clip.xyww;
      }`,
    fragmentShader:`
      varying vec3 v;
      uniform vec3 top,haze,band,lunar;
      uniform float time;
      float hash(vec2 s) {
        vec3 p=fract(s.xyx*vec3(0.1031,0.1113,0.0973));
        p+=dot(p,p.yzx+33.33);
        return fract((p.x+p.y)*p.z);
      }
      void main() {
        vec3 d=normalize(v);
        float a=atan(d.x,-d.z);
        float h=clamp(d.y+.05,0.,1.);
        vec3 col=mix(haze,top,1.-exp(-4.7*h));
        float body=(h-.22-.094*cos(3.*a+time*.15)-.026*sin(9.*a-time*.22));
        float stripe=sin(257.*a+.31*sin(5.*a+time))*.08+.78;
        float light=exp(-max(0.,body)*7.-max(0.,-body)*90.)*stripe;
        col+=band*.26*light;
        body+=.034+.022*sin(a*8.+time*.11);
        col+=band*.153*exp(-max(0.,body)*9.-max(0.,-body)*144.);
        vec2 st=vec2(a,asin(d.y))*74.;
        vec2 cell=floor(st);
        float k=hash(cell);
        vec2 offset=fract(st)-vec2(.177+.663*hash(cell+6.),.177+.663*hash(cell+27.));
        float spark=(1.-smoothstep(.013,.117,length(offset)))*smoothstep(.907,1.,k);
        col+=vec3(1.4,1.68,2.)*spark*(1.+.36*sin(k*689.+time*1.3))*smoothstep(.04,.42,h);
        float disc=length(d-normalize(vec3(.738,.318,-1.)));
        col+=lunar*.458*exp(-10.4*disc);
        col+=lunar*.218*exp(-135.*abs(disc-.102));
        col=mix(col,2.06*lunar,1.-smoothstep(.081,.084,disc));
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const dome = new T.Mesh(new T.SphereGeometry(132,44,26),material);
  dome.renderOrder=-1000;
  return dome;
}

function island(seed:number) {
  const p=new Paint(),b=p.b,l=p.l,r=new Rng(seed);
  rooftops(p, seed);
  const stone=['#353345','#2d2d42','#242035','#403548','#53445e'];
  const glow=['#fbc680','#ffa772','#ffedb1','#ffb78f','#95ded6'];
  for(const d of [-1,1]) {
    for(let j=0;j<6;j++){
      const z=-10+j*4.05;
      const x=d*r.range(10.2,19);
      const y=r.range(-6.1,.1);
      const w=r.range(2.2,4.4);
      const h=r.range(4.2,6.58);
      const body=r.pick(stone);
      b.box(w,h,3.3,body,[x,y-h*.5,z]);
      for(const down of [0,.23,.425])b.box(w+.216,.075,3.56,down===0?'#915e51':'#211d2e',[x,y-down,z]);
      b.cone(w*.91,r.range(1.3,3.3),r.pick(['#482b3b','#1b2630','#252841']),[x,y+.55,z],[0,PI/4,0],4);
      for(let f=0;f<4;f++)for(let a=-1;a<=1;a++){
        const h=y-.9-f*1.14;
        const on=r.chance(.57);
        const g=on?l:b;
        const c=on?r.pick(glow):'#1e1628';
        g.box(.37,.547,.04,c,[x+.57*a,h,z+1.668],undefined,on?1.66:.65);
        g.box(.031,.615,.36,c,[x-w*d*.5,h,z+.841*a],undefined,on?1.42:.62);
        b.box(.076,.039,.417,'#2e2832',[x-(w+.03)*d*.5,h-.126,z+.841*a]);
      }
      if(j%3===1){
        const top=r.range(1.12,4.66);
        b.cyl(.698,.846,5.5,'#4d3843',[x,top-2.75,z],undefined,8);
        b.cyl(.802,.846,.12,'#a4785c',[x,top-.27,z],undefined,8);
        l.cyl(.569,.581,.921,r.pick(glow),[x,top+.353,z],undefined,8,1.66);
        b.cone(.965,2.064,'#273240',[x,top+1.677,z],undefined,8);
        b.cyl(.016,.049,1.84,'#987050',[x,top+2.594,z]);
        l.ball(.094,gold,[x,top+3.48,z],1,6,1.82);
      }
      for(let i=0;i<5;i++){
        b.ball(r.range(1.4,2.1),r.pick(stone),[x+r.range(-2,2),y-h,z+r.range(-2,2)],[1,r.range(1.2,3.72),.94],6);
      }
    }
  }
  return p.finish();
}

function balloon(c:string){
  const p=new Paint();
  p.b.ball(1.44,c,[0,2.8,0],[1,1.25,1],16);
  for(let i=0;i<12;i++){
    const a=i*PI/6;
    const point=(r:number,y:number):XYZ=>[r*Math.sin(a),y,r*Math.cos(a)];
    const pts=[.235,.665,1.072,1.46,1.914,2.33,2.798].map(u=>point(1.446*Math.sin(u),2.8+1.81*Math.cos(u)));
    curve(p.b,pts,.026,'#e4a878',10);
    if(i%3===0)beam(p.b,point(.548,1.157),point(.305,.168),.016,'#584132');
  }
  p.b.cyl(.481,.299,.347,'#533238',[0,1.086,0]);
  p.b.cyl(.366,.29,.508,'#784031',[0,0,0]);
  p.l.ball(.194,'#ffcb6e',[0,.575,0],[.68,1.75,.69],8,4);
  halo(p.group,[0,.556,0],1.78,gold,.61);
  return p.finish();
}

export class Heights {
  private dome=sky();
  private sun=new T.DirectionalLight('#ffd9ad',1.69);
  private rim=new T.DirectionalLight('#969eed',2.02);
  private shade=new T.HemisphereLight('#f5ecd7','#ca8178',1.07);
  private inside=new T.PointLight('#ffd291',10.8,9,1.46);
  private horizon=new T.FogExp2('#614e66',.045);
  private roots=[island(1),island(2),island(3),island(4),island(5)];
  private pod=[new Whale(1,true),new Whale(2,true)];
  private craft=[balloon('#973944'),balloon('#286467'),balloon('#aa633d')];
  private dust:T.Points<T.BufferGeometry,T.PointsMaterial>;
  private seeds=new Float32Array(570);
  private time=0;
  private tint=new T.Color();

  constructor(scene:T.Scene){
    this.sun.position.set(4.9,7.62,3.8);
    this.rim.position.set(-6.7,3.18,-5.65);
    scene.fog=this.horizon;
    scene.add(this.dome,this.sun,this.shade,this.rim,this.inside,...this.roots,...this.craft,...this.pod.map(w=>w.root));
    const cloud=new T.BufferGeometry();
    const pos=new Float32Array(570*3);
    const r=new Rng(4097);
    for(let i=0;i<pos.length;i+=3){
      pos[i]=r.range(-8.5,8.5);pos[i+1]=r.range(-3.5,9);pos[i+2]=this.seeds[i/3]=r.range(-21,21);
    }
    cloud.setAttribute('position',new T.BufferAttribute(pos,3));
    this.dust=new T.Points(cloud,new T.PointsMaterial({map:blur(),color:'#ffeec5',size:.051,depthWrite:false,opacity:.78,transparent:true,blending:T.AdditiveBlending}));
    scene.add(this.dust);
  }
  move(dt:number,metres:number,here:number,low:boolean) {
    const t=(this.time+=low?0:dt);
    const sky=this.dome.material.uniforms;
    sky.time.value=t;
    const quarter=Math.max(0,metres)/(span*5);
    const i=Math.floor(quarter);
    const dawn=smooth(.42,.97,quarter-i);
    const a=colours[wrap(i,colours.length)],b=colours[wrap(i+1,colours.length)];
    for(const [value,key] of [[sky.top.value,'zenith'],[sky.haze.value,'haze'],[sky.band.value,'band'],[sky.lunar.value,'sun'],[this.horizon.color,'fog']] as const)
      value.set(a[key]).lerp(this.tint.set(b[key]),dawn);
    this.rim.color.copy(sky.band.value).lerp(this.tint.set('#90a4ed'),.48);
    const outdoor=smooth(-8,-3,metres);
    const noon=.5+.5*Math.sin(t*.29);
    this.sun.intensity=lerp(1.52,lerp(2.39,1.98,noon),outdoor);
    this.rim.intensity=lerp(1.38,2.02,outdoor);
    this.shade.intensity=lerp(1,1.495,outdoor);
    const track=gallery(metres);
    const run=-track.z;
    const block=arcadeX+swingWidth*.5;
    const aisle=metres>0?arcadeX+track.x:centreX(-metres);
    // The nearest lamp hangs over the record rack. A light following
    // the eye here used to sweep across the wood when the player stood.
    const lamp=entranceZ-.89;
    this.inside.position.set(
      lerp(centreX(lamp),aisle+.16,outdoor),
      lerp(2.044,3.479,outdoor),
      lerp(lamp,here+1.33,outdoor)
    );
    this.inside.intensity=lerp(1.44,10.8,outdoor);
    this.horizon.density=.025+outdoor*.02;
    this.dust.material.opacity=.78*outdoor;
    this.dome.position.set(aisle,0,here);
    // Wrap particles independently in the fog so the field never blinks
    // out as one unit at the end of its repeat.
    this.dust.position.set(block+.62*Math.cos(t*.3),Math.sin(t*.5),here);
    const field=this.dust.geometry.getAttribute('position');
    for(let j=0;j<this.seeds.length;j++)field.setZ(j,wrap(this.seeds[j]+run+t*.1+30,42)-30);
    field.needsUpdate=true;
    for(let j=0;j<this.roots.length;j++){
      const u=wrap(j*24+run+60,120)-60;
      this.roots[j].position.set(block,0,here+u);
    }
    for(let j=0;j<this.pod.length;j++){
      const w=this.pod[j];
      const a=t*.119+j*3.86;
      const x=(j? -1:1)*(9.71+2.62*Math.sin(a));
      const z=13*Math.cos(a+1.6)-6.637;
      w.root.position.set(x+block,3.518+1.791*Math.sin(a+.69)+j*2.738,here+z);
      w.root.rotation.y=Math.atan2(13*Math.sin(a+1.6),2.62*(j?-1:1)*Math.cos(a));
      w.root.rotation.z=.082*Math.cos(a*.64);
      w.swim(t,.123*Math.sin(a+j));
    }
    for(let j=0;j<this.craft.length;j++){
      const a=t*.158+j*2;
      const k=wrap(j*20+run*.41+41,60)-41;
      this.craft[j].position.set(block+(j%2?-1:1)*(14.48+Math.sin(a)*2.419),3.012+1.588*Math.cos(a+j)+j*2.427,here+k);
      this.craft[j].rotation.z=.089*Math.cos(a*.88);
    }
  }
}
