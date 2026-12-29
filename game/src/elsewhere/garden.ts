import * as T from 'three'
import {Builder} from '../core/builder'
import {Rng,smooth} from '../core/math'
import {FIFTH,MADISON} from '../manhattan/line'
import {pin,scatter} from './props'
import {cluster,type SeaStack,type Ledge} from './reefs'
import type {Site} from './site'
import {seaLevel} from './water'
import {plumes} from './plumes'

type Fern={x:number;y:number;z:number;size:number;angle:number;color:number;stack:SeaStack}
const fronds=[0xf08a63,0x6dd5c3,0x76e5e2,0x9684e2,0xe660a0,0xd380ac]

/** The crowns are rooted in the top face of the tilted centre column.
 * Keep open air for the migrating animals and a view of each lamp. */
export function groves(stacks:SeaStack[],columns?:Ledge[][]){
  const rng=new Rng(69827)
  const plants:Fern[]=[]
  const ledges=Array.from({length:5},(_,variant)=>{
    const top:Ledge[]=columns?.[variant]??[]
    if(!columns)cluster(variant,top).dispose()
    return top.filter(p=>p.y<.82&&p.y>.13)
  })
  for(const stack of stacks){
    const {variant,yaw,r,h}=stack
    if(h>121||rng.chance(h<33?.17:.37))continue
    const c=Math.cos(yaw),s=Math.sin(yaw)
    const dx=(variant-2)*.081
    const x=stack.x+r*(c*dx+s*.074)+.001
    const z=stack.z+r*(c*.074-s*dx)+.001
    const clear=Math.min(Math.abs(x-FIFTH),Math.abs(x-MADISON))-12
    const size=Math.min(clear,r*rng.range(.67,1.23),24)
    if(size<2.1)continue
    const color=rng.pick(fronds)
    if(rng.chance(.64)){
      plants.push({x,z,y:seaLevel+h-size*.113,size,color,angle:rng.range(0,6.28),stack})
    }
    // Younger fans spread out on sheltered shelves of the same column.
    const ledge=rng.pick(ledges[variant])
    const u=stack.x+r*(c*ledge.x+s*ledge.z)+.001
    const v=stack.z+r*(c*ledge.z-s*ledge.x)+.001
    const k=Math.min(r*rng.range(.22,.57),Math.min(Math.abs(u-FIFTH),Math.abs(u-MADISON))-12)
    if(k>1.78&&k<17){
      const high=seaLevel-1.13+ledge.y*(h+1.13)
      plants.push({x:u,z:v,y:high-.096*k,size:k,color,angle:rng.range(0,6.28),stack})
    }
  }
  return plants
}

/** Smaller colonies occupy the shoulders below the mature fans.
 * The cap centres and orientation come from the actual basalt mesh. */
export function colonies(stacks:SeaStack[],plants:Fern[],ledges:Ledge[][]){
  const rng=new Rng(248172)
  const coral=[0xec7051,0xc0408e,0x7fcaa9,0xc58143,0xd279b7,0x54b3bd]
  const out:Fern[]=[]
  const occupied=new Map<SeaStack,Fern[]>()
  for(const f of plants){
    let all=occupied.get(f.stack)
    if(!all)occupied.set(f.stack,all=[])
    all.push(f)
  }
  for(const stack of stacks){
    const {x,z,r,h,variant,yaw}=stack
    if(z< -3220||z>296||x< -153||x>303)continue
    const s=Math.sin(yaw),c=Math.cos(yaw),planted=occupied.get(stack)
    const tops=rng.shuffle(ledges[variant].filter(q=>q.y<.569&&q.y*(h+1.13)>1.497))
    const n=rng.int(4,8)
    for(const q of tops.slice(0,n)){
      const px=x+r*(q.x*c+q.z*s)+.001
      const pz=z+r*(q.z*c-q.x*s)+.001
      if(planted?.some(f=>Math.abs(f.x-px)+Math.abs(f.z-pz)<.08))continue
      const y=seaLevel-1.13+q.y*(h+1.13)
      const edge=r-Math.hypot(px-x,pz-z)
      const size=Math.min(4.27,rng.range(.107,.19)*r,edge*1.27)
      if(size<.37)continue
      out.push({x:px,z:pz,y:y-.078*size,angle:rng.next()*6.28,size,color:rng.pick(coral),stack})
    }
  }
  return out
}

/** Paired fans with ridged blades. Each ribbon is cupped across its
 * width with a waved edge and a taper towards the free end. */
function fan(short:boolean){
  const p:number[]=[],uv:number[]=[],seeds:number[]=[],index:number[]=[]
  const count=short?7:10,n=short?8:16,m=short?2:4
  for(let i=0;i<count;i++){
    const angle=i*2.39996
    const s=Math.sin(angle),c=Math.cos(angle)
    const low=i%2===0
    const outward=low?.79+.14*Math.sin(7.11*i):.36+.19*Math.cos(7.2*i)
    const rise=low?.46+.073*Math.sin(i*7.34):.84+.19*Math.cos(i*8.45)
    for(let j=0;j<=n;j++){
      const t=j/n
      const width=(low?.138:.157)*Math.pow(Math.max(0,Math.sin(Math.PI*t)),.72)*(.63+.49*t)
      const bend=Math.sin(t*1.13)
      const center=outward*(.29*t+.82*t**1.5)
      const high=.24+(low?rise*Math.sin(t*2.68):rise*bend)
      for(let v=0;v<=m;v++){
        const k=v/m*2-1
        const along=k*width*(.91+.12*Math.cos(t*51+i*.61))
        const curled=width*k*k*(.63+.22*Math.cos(t*19.7+i))
        const ripple=.139*t*t*Math.sin(7.18*t+.46*i)
        const d=along+ripple
        const dist=center+curled*(low?-.43:-.72)
        const y=high+curled+.064*width*Math.sin(47*t+i)
        const start=p.length/3
        p.push(s*dist+c*d,y,c*dist-s*d)
        uv.push(k,t)
        seeds.push(i*.103)
        if(j<n&&v<m)index.push(start,start+m+1,start+1,start+1,start+m+1,start+m+2)
      }
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setAttribute('seed',new T.Float32BufferAttribute(seeds,1))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

const sway=/*glsl*/`
  uniform float seconds,storm;
  attribute float seed;
  vec3 openBlade(){
    vec3 leaf=position;
    vec3 place=instanceMatrix[3].xyz;
    float at=place.x*.461+place.z*.31;
    if(seed<0.){
      float h=smoothstep(.247,.843,position.y);
      float motion=at+1.347*seconds+position.x*8.71-position.z*1.41;
      leaf.x+=.052*h*(sin(motion)+.67*cos(motion*1.84));
      leaf.z+=.042*h*cos(motion*1.41);
      return leaf;
    }
    float variation=.5+.5*sin(.419*at);
    float phase=seconds*(.921+.39*variation)+at+seed*5.341-uv.y*1.7;
    float breeze=(1.+storm*.71)*uv.y*uv.y;
    float weight=sin(phase)+.41*sin(2.37*phase-.371*uv.y);
    if(seed<1.){
      float size=.777+.232*variation;
      leaf.xz*=size;
      leaf.y+=.183*(1.-variation)*uv.y;
      leaf.y+=.041*breeze*cos(2.17*phase+leaf.x);
    }else{
      float opening=sin(seed*3.187+at*.31);
      leaf.xz*=.867+.124*opening;
      leaf.y*=.914+.115*opening;
      breeze*=seed>2.58?.76:1.16;
    }
    leaf.x+=breeze*(.047*weight+.028*cos(phase*.79));
    leaf.z+=breeze*.036*cos(phase*1.31);
    return leaf;
  }
`

function shade(site:Site){
  const depth=site.material(new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide}))
  depth.customProgramCacheKey=()=>'reef-wind'
  depth.onBeforeCompile=s=>{
    Object.assign(s.uniforms,site.u)
    s.vertexShader=sway+s.vertexShader.replace('#include <begin_vertex>','vec3 transformed=openBlade();')
  }
  return depth
}

function leaves(site:Site){
  return new T.ShaderMaterial({
    uniforms:site.u,side:T.DoubleSide,
    vertexShader:sway+/*glsl*/`
      varying vec3 axis,tint,p;
      varying vec2 coord;
      varying float age;
      void main(){
        vec3 blade=openBlade();
        p=(instanceMatrix*vec4(blade,1.)).xyz;
        axis=normalize(mat3(instanceMatrix)*(normal+vec3(0.,.0001,0.)));
        coord=uv;
        tint=instanceColor;
        age=seed;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }
    `,
    fragmentShader:/*glsl*/`
      uniform sampler2D field;
      uniform vec3 solar,fogTone;
      uniform float seconds,fogRate,dark;
      varying vec3 axis,tint,p;
      varying vec2 coord;
      varying float age;
      void main(){
        float x=abs(coord.x),t=coord.y;
        vec3 n=normalize(axis);
        vec4 tissue=texture2D(field,vec2(x*.211+age,t*.887));
        float edge=smoothstep(.71,.99,x);
        float stem=1.-smoothstep(.017,.063,x);
        float w=t*122.-x*9.3+1.61*tissue.r;
        float vein=.36*smoothstep(.74,.98,cos(w))+.58*stem;
        float pigment=.62+.25*tissue.g+.21*tissue.b;
        vec3 thin=mix(vec3(.021,.063,.106),tint,smoothstep(.08,.81,t));
        float facing=abs(dot(n,solar));
        vec3 light=thin*pigment*(.67+.48*facing)*(1.-dark*.6);
        vec3 fringe=mix(tint,vec3(.42,1.17,.92),.49);
        float pulse=.72+.28*sin(t*9.84+age*8.43-seconds*.79);
        light+=fringe*(vein*.49+edge)*pulse*(.41+.65*dark);
        if(age>1.){
          float cap=smoothstep(.751,.974,t);
          float ivory=smoothstep(.831,.98,t);
          float ring=.591+.41*cos(t*57.7+age*6.17);
          float salt=tissue.r*.481+tissue.g*.349+tissue.b*.17;
          vec3 lip=mix(vec3(.167,1.21,.897),vec3(1.29,.473,.164),.5+.5*sin(age*7.31));
          vec3 shell=mix(vec3(.014,.071,.061),thin,smoothstep(.077,.681,t));
          light=shell*(.43+.431*salt+.269*ring+.41*facing)*(1.-.56*dark);
          light+=cap*lip*pulse*(.189+ivory*.374+.317*dark);
          light+=edge*lip*(.174+.301*dark)*tissue.r;
          if(age>2.58)light=mix(vec3(.019,.073,.057),tint,.39*salt+.27*t)*(.74+.37*vein+.37*facing);
        }
        if(age<.0){
          vec4 chips=texture2D(field,vec2(coord.x*.918+.239*t,t*1.61));
          float scale=cos(184.3*t+3.81*chips.g+2.81*cos(coord.x*15.18));
          float stripe=sin(22.*coord.x+10.91*t+.911*chips.r);
          float grit=.39*chips.g+.27*chips.b+.34*chips.r;
          vec3 bark=mix(vec3(.026,.069,.043),vec3(.079,.277,.191),grit);
          bark*=.817+.191*scale+.31*stripe;
          bark+=tint*(.091+.163*smoothstep(.31,.61,t));
          if(age< -2.27)bark*=vec3(.81,.591,.531);
          if(age< -2.647)bark=mix(vec3(.094,.179,.123),tint,.39*grit);
          light=bark*(.33+.91*facing)*(1.-.46*dark);
          float vine=smoothstep(.77,.976,stripe)*smoothstep(.327,.71,grit);
          light+=vec3(.143,.781,.617)*vine*(.294+.69*dark);
          if(age< -2.961){
            float bulbPulse=.871+.129*sin(1.73*seconds+p.y*.68);
            light=mix(tint,vec3(1.23,.669,.241),.69)*bulbPulse*(.61+.59*facing+.271*grit);
          }
        }
        float mist=fogRate*distance(cameraPosition,p);
        gl_FragColor=vec4(mix(fogTone,light,exp(-mist*mist)),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })
}

/** A fluted, twisting holdfast hides the roots below the platform.
 * The stalk and its seven tips bend continuously with the fan. */
function bulb(){
  const b=new Builder('indexed')
  const profile=[[.054,0],[.09,.109],[.071,.177],[.058,.226],[.069,.267],[.059,.314],[.033,.381],[0,.436]]
  const bulb=new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),36)
  const p=bulb.attributes.position
  for(let i=0;i<p.count;i++){
    const angle=Math.atan2(p.getX(i),p.getZ(i))
    const k=1+.139*Math.sin(angle*7+p.getY(i)*11.41)+.074*Math.sin(angle*13-p.getY(i)*6.27)
    p.setXYZ(i,p.getX(i)*k,p.getY(i),p.getZ(i)*k)
  }
  bulb.computeVertexNormals()
  const tag:number[]=[]
  function surface(id:number){while(tag.length<b.vertexCount)tag.push(id)}
  b.add(bulb,0xffffff)
  surface(-1)
  for(let i=0;i<7;i++){
    const angle=i*2.39996
    const at=(d:number,y:number,twist=0)=>new T.Vector3(d*Math.sin(angle+twist),y,d*Math.cos(angle+twist))
    const root=new T.CatmullRomCurve3([at(.073,.031,1.147),at(.091,.126,.41),at(.069,.191,.168),at(.04,.266)])
    b.add(new T.TubeGeometry(root,6,.014,5),0xffffff)
    surface(-2.36)
    const top=.57+.26*smooth(-1,1,Math.sin(i*4.81))
    const head=at(.143,top)
    const pistil=new T.CatmullRomCurve3([at(.031,.24,.279),at(.071,.339),at(.137,top*.814,-.118),head])
    b.add(new T.TubeGeometry(pistil,7,.009,5),0xffffff)
    surface(-2.82)
    b.ball(.026,0xffffff,head.toArray(),[1,1.72,1],7)
    surface(-3)
  }
  const g=b.geometry()
  const pos=g.attributes.position
  const uv:number[]=[]
  for(let i=0;i<pos.count;i++){
    uv.push(Math.atan2(pos.getX(i),pos.getZ(i))/Math.PI,pos.getY(i))
  }
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setAttribute('seed',new T.Float32BufferAttribute(tag,1))
  g.deleteAttribute('color')
  return g
}

export function* garden(site:Site,islands:SeaStack[],ledges:Ledge[][]){
  const plants=groves(islands,ledges)
  const pins=plants.map(f=>pin(f.x,f.y,f.z,f.angle,f.size,new T.Color(f.color)))
  const leaf=leaves(site)
  const fans=scatter(site,'Marine fans',fan(false),leaf,pins,{far:168,mirror:true,cast:true,receive:false})
  fans.customDepthMaterial=shade(site)
  scatter(site,'Far marine fans',fan(true),leaf,pins,{near:168,far:612,mirror:true,receive:false})
  yield
  const pools=colonies(islands,plants,ledges)
  const base=pools.map(f=>pin(f.x,f.y,f.z,f.angle,f.size,new T.Color(f.color)))
  scatter(site,'Tidal plumes',plumes(),leaf,base,{far:48,mirror:true,receive:false})
  scatter(site,'Small plumes',plumes(true),leaf,base,{near:48,far:131,mirror:true,receive:false})
  yield
  const roots=plants.map(f=>pin(f.x,f.y,f.z,f.angle,f.size))
  const trunk=scatter(site,'Reef flowers',bulb(),leaf,pins,{far:129,mirror:true,cast:true,receive:false})
  trunk.customDepthMaterial=fans.customDepthMaterial
  const stem=new Builder('indexed').cyl(.055,.123,.33,0x4e847e,[0,.161,0],undefined,6)
  scatter(site,'Crown stems',stem,site.paint,roots,{near:129,far:612,mirror:true})
}
