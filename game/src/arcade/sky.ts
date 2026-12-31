import * as T from 'three';
import { Rng, smooth, lerp } from '../core/math';
import { Paint, PI, gold, blur } from '../inside/art';
import { balloon } from './air';
import { nightPlate } from './moon';
import { NightMail } from './mail';
import { rooftops, DistrictTime, type Spindle } from './skyline';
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
      lunar:{value:new T.Color()}, time:{value:0}, night:{value:nightPlate()}
    },
    vertexShader:`
      varying vec3 v;
      void main(){
        v=position;
        // Keep translation out of both sides of the last-row plane.
        // Crossing the aisle can change the skyline, never the moon.
        vec4 clip=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
        gl_Position=clip.xyww;
      }`,
    fragmentShader:`
      varying vec3 v;
      uniform vec3 top,haze,band,lunar;
      uniform float time;
      uniform sampler2D night;
      float hash(vec2 s) {
        vec3 p=fract(s.xyx*vec3(0.1031,0.1113,0.0973));
        p+=dot(p,p.yzx+33.33);
        return fract((p.x+p.y)*p.z);
      }
      void main() {
        vec3 d=normalize(v);
        float a=atan(d.x,-d.z);
        float h=clamp(d.y+.05,0.,1.);
        float skyAltitude=1.-exp(-4.7*h);
        vec3 col=mix(haze,top,skyAltitude);
        float theta=a*.15915494309;
        vec2 field=texture2D(night,vec2(2.*theta-time*.00043,d.y*.65-time*.00019)).gb-.5;
        vec2 mist=texture2D(night,vec2(5.*theta+time*.00063,d.y*.91+.02*field.x)).gb-.5;
        float curtain=smoothstep(-.01,.12,d.y)*(1.-smoothstep(.5,.87,d.y));
        float body=(h-.222-.094*cos(3.*a+time*.15)-.026*sin(9.*a-time*.22))+field.x*.032;
        float stripe=sin(257.*a+.31*sin(5.*a+time))*.059+field.y*.47+.78;
        float light=exp(-max(0.,body)*7.-max(0.,-body)*85.)*stripe;
        col+=band*.29*light*curtain;
        body+=.034+.022*sin(a*8.+time*.11);
        col+=band*.15*exp(-max(0.,body)*9.-max(0.,-body)*144.)*curtain;
        // Stereographic projection has no cut at the back of the walk.
        vec2 st=134.*d.xz/(1.+max(d.y,-.08));
        vec2 cell=floor(st);
        float k=hash(cell);
        vec2 offset=fract(st)-vec2(.177+.663*hash(cell+6.),.177+.663*hash(cell+27.));
        float core=length(offset);
        float spark=exp(-core*core*215.)*smoothstep(.886,1.,k);
        float bloom=.08*smoothstep(.987,1.,k)*exp(-core*core*22.);
        vec3 star=mix(vec3(1.25,1.6,2.),vec3(1.63,1.3,.94),hash(cell+5.));
        col+=star*(spark+bloom)*(1.+.28*sin(k*689.+time*1.3))*smoothstep(.015,.47,h);
        // Low banks are elongated towards the horizon and nearly still.
        float bank=.52*field.x+.238*field.y+.335*mist.x+.13*mist.y;
        float cloud=smoothstep(.024,.29,bank)*exp(-abs(d.y-.076)*4.6);
        col=mix(col,band*.59+haze*.36,cloud*.51);
        col*=.996+field.x*.109;
        vec3 aim=normalize(vec3(.738,.318,-1.));
        vec3 east=normalize(cross(aim,vec3(0.,1.,0.)));
        vec3 north=cross(east,aim);
        float disc=length(d-aim);
        col+=lunar*.411*exp(-10.7*disc);
        col+=lunar*.128*exp(-120.*abs(disc-.115));
        vec2 uv=vec2(dot(d,east),dot(d,north))/.082;
        float radial=clamp(dot(uv,uv),0.,1.);
        vec3 normal=vec3(uv,sqrt(1.-radial));
        float paper=texture2D(night,.5+uv*(.429+.056*radial)).r;
        float phase=dot(normal,normalize(vec3(-.46,.21,1.)));
        vec3 ice=mix(vec3(.225,.31,.49),lunar,smoothstep(-.31,.325,phase));
        vec3 terrain=ice*(.49+paper*1.78)*(.77+.39*max(phase,0.));
        terrain+=lunar*.217*pow(radial,5.);
        float rim=clamp(fwidth(disc),.00021,.003)*.63;
        col=mix(col,terrain,1.-smoothstep(.082-rim,.082+rim,disc));
        col+=lunar*cloud*.08;
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const dome = new T.Mesh(new T.SphereGeometry(132,44,26),material);
  dome.renderOrder=-1000;
  return dome;
}

function island(seed:number,stations:Spindle[]) {
  const p=new Paint(),b=p.b,l=p.l,r=new Rng(seed);
  rooftops(p,seed,stations);
  const stone=['#353345','#2d2d42','#242035','#403548','#53445e'];
  const glow=['#fbc680','#ffa772','#ffedb1','#ffb78f','#95ded6'];
  for(const d of [-1,1]) {
    for(let j=0;j<6;j++){
      const z=-10+j*4.05;
      const x=d*r.range(14.62,16.67);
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

export class Heights {
  private dome=sky();
  private sun=new T.DirectionalLight('#ffd9ad',1.69);
  private rim=new T.DirectionalLight('#969eed',2.02);
  private shade=new T.HemisphereLight('#f5ecd7','#ca8178',1.07);
  private inside=new T.PointLight('#ffd291',10.8,9,1.46);
  private horizon=new T.FogExp2('#614e66',.045);
  private mail=new NightMail();
  private stations:Spindle[]=[];
  private roots=[1,2,3,4,5].map(i=>island(i,this.stations));
  readonly dials=new DistrictTime(this.stations);
  private pod=[new Whale(1,true),new Whale(2,true)];
  private craft=[balloon(0),balloon(1),balloon(2)];
  private dust:T.Points<T.BufferGeometry,T.PointsMaterial>;
  private seeds=new Float32Array(570);
  private time=0;
  private tint=new T.Color();

  constructor(scene:T.Scene){
    this.sun.position.set(4.9,7.62,3.8);
    this.rim.position.set(-6.7,3.18,-5.65);
    scene.fog=this.horizon;
    for(const root of this.roots)root.add(this.mail.bridge.clone());
    scene.add(this.mail.root,this.dials.hours,this.dials.minutes);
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
    this.mail.move(t,block,here,run);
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
    this.dials.place();
    // The air lanes are fixed to the masonry. Walking (or moving the
    // floating origin) can't propel anything through the night sky.
    for(let j=0;j<this.pod.length;j++){
      const w=this.pod[j];
      const sign=j?-1:1;
      const a=t*.137+j*4.73;
      const b=t*.166+j*2.24-.72;
      const x=sign*(9.346+.72*Math.sin(a));
      const z=wrap(run+1.873*t-32+64*j+64,128)-64;
      const dx=sign*.72*.137*Math.cos(a),dy=.166*1.39*Math.cos(b);
      w.root.position.set(x+block,3.887+1.39*Math.sin(b),here+z);
      w.root.rotation.set(0,Math.atan2(-1.873,dx),Math.atan2(dy,Math.hypot(dx,1.873)),'YXZ');
      w.swim(t,.103*Math.sin(a+j));
    }
    for(let j=0;j<this.craft.length;j++){
      const a=t*.106+j*1.99;
      const z=wrap(run-23+j*42+t*(j===1?.732:-.758)+64,128)-64;
      this.craft[j].position.set(block+(j%2?-1:1)*(12.288+Math.sin(a)*.43),6.117+1.24*Math.cos(a)+j*.86,here+z);
      this.craft[j].rotation.set(.044*Math.sin(a),.146*Math.sin(a*.61),.069*Math.cos(a*.88));
    }
  }
}
