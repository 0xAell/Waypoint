import * as T from 'three'
import {Builder} from '../core/builder'
import {breach,type Leap} from './breach'
import {reflect} from './film'
import type {Site} from './site'
import type {V} from './props'
import {seaLevel,waveField} from './water'
import {spray} from './spray'

/** A continuous body, swept pectoral and pelvic fins, dorsal sail and
 * a long deeply forked tail. Every surface shares the same moving spine. */
function ribbonfish(){
  const fish=new Builder('indexed')
  const TAU=Math.PI*2
  function panel(n:number,m:number,color:number,point:(u:number,v:number)=>V){
    const p:number[]=[],index:number[]=[]
    for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
      const a=p.length/3,b=a+m+1
      p.push(...point(i/n,j/m))
      if(i<n&&j<m)index.push(a,a+1,b,b,a+1,b+1)
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(p,3))
    g.setIndex(index)
    fish.add(g,color)
  }
  function skin(t:number,u:number):V{
    const belly=.003+.832*Math.pow(Math.sin(Math.PI*t),.62)*(.33+.987*t)
    const wide=belly*(.827+.43*t*t)
    const h=.23*(1-t)**3-.14*(t-.63)
    return [wide*Math.cos(u*TAU),h+belly*Math.sin(u*TAU),-3.29+5.91*t]
  }
  panel(35,22,0xffffff,skin)
  for(const side of [-1,1]){
    for(const small of [false,true]){
      panel(19,11,0xfd4700,(t,u)=>{
        const width=(1-t)**.83*(small?1.07:2.16)
        const x=(small?.29:.433)+(small?1.42:2.51)*t
        const z=(small?-1.158:.191)+width*(u-.52)-(small?1.61:1.728)*t**2
        const y=(small?-.224:.069)+(small?-.676:.912)*t**1.68
          +width*(.071*Math.sin(u*3.14159)+.017*t*Math.sin(u*51.61))
        return [x*side,y,z]
      })
    }
    panel(21,8,0xfe7e00,(t,u)=>{
      const radius=Math.sin(Math.PI*t)**.83
      const y=.197+.134*t+side*(.034+.086*u+1.19*Math.sin(t*1.84)*(1-t*.171))
      return [.163*radius*Math.sin(t*8.26),y,-2.58-2.41*t+.493*radius*(2*u-1)-.34*t*u]
    })
    const [x,y,z]=skin(.821,.026)
    fish.ball(.166,0x54294e,[side*x,y,z],[1,.964,1.167],12)
    fish.ball(.124,0x417d8a,[side*(x+.087),y+.009,z+.058],1,11,1.57)
    fish.ball(.088,0x04101a,[side*(x+.129),y+.003,z+.091],1,10)
    fish.ball(.026,0xd7fff9,[side*(x+.201),y+.033,z+.128],1,7,2.13)
  }
  panel(25,10,0xfe7e00,(t,u)=>{
    const [,y,z]=skin(.145+t*.571,.25)
    const h=.872*Math.sin(Math.PI*t)**.817*(.35+1.25*t*t)
    return [.059*u*Math.sin(t*15.84),y-.168+u*(h+.136),z-u*h*.84]
  })
  return fish.geometry()
}

function iridescence(site:Site){
  return new T.ShaderMaterial({
    uniforms:site.u,vertexColors:true,side:T.DoubleSide,
    vertexShader:/*glsl*/`
      uniform float seconds;
      varying vec3 world,axis,local,ink;
      varying float variety,freeboard;
      ${waveField}
      void main(){
        ink=color;
        local=position;
        variety=instanceColor.x;
        float beat=seconds*5.39+instanceColor.y;
        vec3 n=normal;
        vec3 p=position;
        // A twist at the shoulder changes the angle of attack of
        // the fin. Its free edge follows a fraction of a beat later.
        if(ink.r>.86&&ink.g<.099){
          float arm=max(0.,abs(p.x)-.65);
          float flap=sign(p.x)*(.38*sin(beat-1.14*arm+.63*p.z)+.073);
          mat2 fold=mat2(cos(flap),sin(flap),-sin(flap),cos(flap));
          vec2 pivot=vec2(sign(p.x)*.65,.0);
          p.xy=fold*(p.xy-pivot)+pivot;
          n.xy=fold*n.xy;
        }
        float span=max(0.,1.17-p.z);
        float bend=0.;
        vec2 spine=vec2(0.);
        for(int j=0;j<8;j++){
          float k=float(j);
          float part=clamp(span-k*.81,0.,.81);
          float a=(.032+.061*k)*sin(beat-.587*k);
          spine+=part*vec2(sin(a),cos(a));
          bend=mix(bend,a,smoothstep(.0,.79,part));
        }
        mat2 flex=mat2(cos(bend),sin(bend),-sin(bend),cos(bend));
        p.xz=vec2(spine.x,1.17-spine.y+max(0.,p.z-1.17))+flex*vec2(p.x,0.);
        n.xz=flex*n.xz;
        world=(instanceMatrix*vec4(p,1.)).xyz;
        axis=mat3(instanceMatrix)*n;
        freeboard=world.y-${seaLevel}-swell(world.xz).x;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }
    `,
    fragmentShader:/*glsl*/`
      uniform sampler2D field;
      uniform vec3 fogTone,solar;
      uniform float seconds,dark,fogRate;
      varying vec3 world,axis,local,ink;
      varying float variety,freeboard;
      void main(){
        if(freeboard<-.08)discard;
        vec3 n=normalize(axis),view=normalize(cameraPosition-world);
        if(dot(n,view)<0.)n=-n;
        float facing=max(0.,dot(n,solar));
        float rim=pow(clamp(1.-dot(n,view),0.,1.),2.);
        float light=.47+.79*facing;
        vec3 p=vec3(abs(local.x),local.yz);
        vec4 spot=texture2D(field,vec2(p.z+.37*p.x,p.y+.07*p.x)*.391);
        vec4 fine=texture2D(field,p.zy*.817);
        float side=p.y+.118*p.z-.106*cos(2.27*p.z);
        float shimmer=cos(44.21*p.z+18.34*p.y+4.1*spot.g+sin(67.13*p.y));
        vec3 pigment=mix(vec3(.91,.271,.039),vec3(.861,.043,.112),variety);
        vec3 crown=mix(vec3(.367,.011,.168),vec3(.194,.037,.246),variety);
        vec3 base=mix(pigment,crown,smoothstep(.09,.663,side+.193*spot.r));
        base=mix(base,vec3(.997,.81,.579),1.-smoothstep(-.57,-.21,side));
        float fleck=smoothstep(.622,.81,.58*spot.g+.42*fine.r);
        float line=abs(side-.024*cos(p.z*4.1));
        float strip=1.-smoothstep(.013,.061,line);
        float bar=cos(17.2*p.z-7.12*side+2.71*spot.r);
        float gill=smoothstep(.339,.98,bar)*smoothstep(.31,.57,p.z)*
          (1.-smoothstep(.97,1.33,p.z))*(1.-smoothstep(.23,.47,abs(p.y)));
        vec2 scales=vec2(12.7*p.z+2.71*p.y,18.4*p.y+1.11*p.z);
        float cell=length(fwidth(scales));
        scales.x+=.5*mod(floor(scales.y),2.);
        scales=fract(scales)-.5;
        float scaleRim=smoothstep(.33,.46,scales.x+.67*scales.y*scales.y)*(1.-smoothstep(.31,.81,cell));
        base*=.654+.423*spot.r+.17*fine.y+.074*shimmer-.373*gill-.196*scaleRim;
        vec3 pearl=mix(vec3(.032,.963,1.047),vec3(.86,1.03,.466),variety);
        float pulse=.827+.173*sin(seconds*3.64+p.z*6.17);
        float glow=strip*(.791+.15*bar)+fleck*.91+rim*.28;
        float sheen=pow(max(0.,dot(n,normalize(view+solar))),61.)*1.39;
        if(ink.r>.86&&ink.g<.5){
          float flute=cos((p.z+.768*p.x+.693*p.y)*24.91);
          base=mix(crown,pigment,spot.r*.729+.154);
          base*=.817+.371*flute+.136*spot.g;
          light=.767+.29*abs(dot(n,solar));
          glow=.18*fleck+.214*rim+.19*smoothstep(.837,1.,flute);
          glow+=.683*smoothstep(1.74,2.79,p.x)+.71*smoothstep(2.79,4.41,-p.z);
        }
        vec3 col=base*light*(1.-.63*dark)+glow*pearl*pulse+sheen*(1.-.81*dark);
        float lip=abs(p.y+.046+.079*sin(4.49*(p.z-1.973)));
        float mouth=smoothstep(1.97,2.176,p.z)*(1.-smoothstep(.015,.039,lip));
        col=mix(col,vec3(.063,.004,.017),mouth*.961);
        if(ink.r<.86){
          col=ink*(.774+rim*.93+.49*light)+sheen*.91;
        }
        float d=fogRate*distance(cameraPosition,world);
        gl_FragColor=vec4(mix(fogTone,col,exp(-d*d)),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })
}

export function skimmers(site:Site,pods:Leap[]){
  const fish=new T.InstancedMesh(ribbonfish(),iridescence(site),pods.length)
  fish.name='Ribbonfish'
  fish.instanceMatrix.setUsage(T.DynamicDrawUsage)
  const tint=new T.Color()
  fish.setColorAt(0,tint)
  fish.frustumCulled=false
  site.root.add(reflect(fish))
  const m=new T.Matrix4(),rot=new T.Euler(),size=new T.Vector3()
  const wake=spray(site)
  site.move.push(()=>{
    wake.begin()
    fish.count=0
    for(const q of pods){
      if(Math.hypot(site.focus.x-q.x0,site.focus.z-q.z0)>(site.small?137:231))continue
      const p=breach(q,site.time)
      if(!p)continue
      wake.land(q.x0,p.head,q.z0,p.yaw,q.size,p.age,false)
      wake.land(q.x1,p.tail,q.z1,p.yaw,q.size,p.age-q.flight,true)
      if(p.y<seaLevel-6)continue
      rot.set(p.pitch,p.yaw,p.bank,'YXZ')
      m.makeRotationFromEuler(rot).scale(size.setScalar(q.size)).setPosition(p.x,p.y,p.z)
      fish.setMatrixAt(fish.count,m)
      fish.setColorAt(fish.count++,tint.setRGB(q.ink,q.start,1))
    }
    wake.end()
    fish.visible=fish.count>0
    fish.instanceMatrix.needsUpdate=true
    fish.instanceColor!.needsUpdate=true
  })
  return wake.hits
}
