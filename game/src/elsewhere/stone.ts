import * as T from 'three'
import {strips} from './terrain'
import {erode} from './wastes'
import {surveys,clearTrack} from './rover'
import type {oreFields} from './outpost'
import {fbm,noise2,Rng,smooth} from '../core/math'
import {elevation,FIFTH,latitude,MADISON} from '../manhattan/line'
import {blocks} from './surface'
import {pin,scatter,type Pin} from './props'
import type {Site} from './site'
import {layers,escarpments,tableRock,profiles} from './buttes'

const passes=[[FIFTH,93,1.05],[FIFTH,84,.93],[FIFTH,76,1.18],[FIFTH,66,.92],
  [MADISON,90,1.11],[MADISON,82,1],[MADISON,71,1.21],[MADISON,62,.96]]
export const archedPasses=passes.map(([x,i,size])=>({
  x,z:(latitude(i)+latitude(i+1))*.5,size,seed:6033+i,
}))

/** A bent, fissured stratum with a wider foot and a varying undercut.
 * Profile is local to the avenue. Keep the feet outside its sidewalks. */
const crowns:Record<number,[number,number,number,number,number]>={
  // Position, width and relief of the ridge. The fourth parameter
  // leaves a second remnant after the cliff separates along a joint.
  93:[-.51,.34,3.32,1.83,.17],
  84:[.58,.28,18.9,0,.72],
  76:[-.56,.36,22.7,7.5,-.83],
  66:[.15,.61,5.6,1.8,.16],
  90:[.47,.33,19.8,0,1.18],
  82:[-.66,.24,19.9,2.9,-.48],
  71:[.594,.25,18.1,19.3,.64],
  62:[-.514,.42,11.77,2.49,.293],
}

const crown=(u:number)=>Math.exp(-((u*u)**2))

export function arch(seed:number){
  const rng=new Rng(seed)
  const h=rng.range(31,48),r=rng.range(28.7,33.5),lean=rng.range(-3.8,3.8)
  const sweep=rng.range(-6,6),depth=rng.range(1.15,1.76)
  const n=87,m=41
  const [axis,span,relief,mate,drift]=crowns[seed-6033]??crowns[93]
  return layers(n,m,(i,j)=>{
    const t=i*Math.PI/n,phi=j*2*Math.PI/m
    const a=Math.cos(t),b=Math.sin(t),c=Math.cos(phi),d=Math.sin(phi)
    const rib=5.26+5.2*a**4+4*(noise2(seed+2.1*t,3)-.5)
    const weather=fbm(i*.115+seed+2.4*c,d*3,3)-.52
    const size=rib*(1+.49*weather)+.37*Math.sin(i*.73)+rng.range(-.42,.42)
    const len=Math.hypot(h*a,r*b)
    const x=r*a+b*lean+c*size*h*a/len
    const y=h*b-5+c*size*r*b/len+2.3*Math.sin(t*2.8)
    const z=d*size*depth+sweep*a+1.3*Math.sin(t*5+seed)
    const angle=a+d*.087+(weather-.11)*.105
    const cap=smooth(-.39,.91,c)*smooth(.14,.61,b)*smooth(9,18,y)
    const height=relief*crown((angle-axis)/span)+mate*crown((angle+axis*.9)/(span*.82))
    const ridge=cap*height
    const runback=(.17*Math.sin(y*.317+d)+.12+weather)*ridge*.421
    return [x+drift*ridge*.071+runback,y+ridge,z+d*ridge*.103+drift*ridge*.092]
  })
}

function sandstone(site:Site){
  const material=new T.MeshLambertMaterial()
  material.onBeforeCompile=s=>{
    s.uniforms.field=site.u.field
    const shared='varying vec3 strata; varying vec3 exposure;\n'
    s.vertexShader=shared+s.vertexShader.replace('#include <project_vertex>',/*glsl*/`
      #include <project_vertex>
      vec4 point=vec4(position,1.);
      #ifdef USE_INSTANCING
        point=instanceMatrix*point;
      #endif
      strata=(modelMatrix*point).xyz;
      exposure=inverseTransformDirection(transformedNormal,viewMatrix);
    `)
    s.fragmentShader=shared+'uniform sampler2D field;\n'+s.fragmentShader.replace('#include <color_fragment>',/*glsl*/`
      #include <color_fragment>
      vec3 p=strata;
      vec3 n=normalize(exposure);
      vec3 a=n*n;
      vec2 joint=vec2(.038,.005);
      vec4 v=a.x*texture2D(field,p.zy*joint)+a.z*texture2D(field,p.xy*joint)+a.y*texture2D(field,p.xz*.03);
      vec4 q=texture2D(field,p.xz*.012);
      vec4 grit=mix(texture2D(field,vec2(.097*dot(p.xz,vec2(.74,.85)),.187*p.y)),texture2D(field,p.xz*.21),a.y);
      float wind=p.y+1.79*q.x+v.g*.22+sin(p.x*.115+p.z*.053)*.93+.063*grit.g;
      vec4 seam=texture2D(field,vec2(.185+.019*(q.x-.5),wind*.028));
      float strataBand=dot(seam,vec4(.44,.26,.19,.11));
      float split=smoothstep(.17,.27,v.r*.46+v.g*.35+v.b*.19);
      float crack=abs(v.r+.174*v.g+.067*v.b+.034*grit.x-.478);
      float fault=1.-smoothstep(.009,.027+fwidth(crack),crack);
      fault*=smoothstep(.31,.63,v.g+.17*grit.g)*(1.-smoothstep(.21,.48,fwidth(crack)));
      float bed=abs(strataBand+.049*v.g-.541);
      float ledge=1.-smoothstep(.006,.021+fwidth(bed),bed);
      ledge*=smoothstep(.43,.63,q.y+.1*seam.y);
      float sand=smoothstep(.42,.91,n.y+.28*(grit.r-.5));
      vec3 loam=mix(vec3(.19,.049,.041),vec3(.71,.225,.118),smoothstep(.24,.68,strataBand));
      loam*=.52+.45*split+.27*(v.g-.4);
      float chalk=smoothstep(.67,.79,strataBand+.09*q.g-.04);
      loam=mix(loam,vec3(.72,.394,.226),.65*chalk+.24*ledge);
      loam*=1.-.385*fault;
      // Sand is sorted by the prevailing wind. Pale dunes retain
      // coarse grains and dark laminae on their sheltered flanks.
      vec2 air=mat2(.9331,.3595,-.3595,.9331)*p.xz;
      vec4 trail=texture2D(field,air*vec2(.037,.067));
      vec4 rubble=texture2D(field,air*vec2(.139,.211)+.039*trail.rg);
      float size=max(.001,length(fwidth(air)));
      float turn=air.x+.54*sin(air.y*.271+3.2*q.r)+.427*trail.r+.321*rubble.r;
      float ripple=cos(turn*8.34+trail.g*1.81+grit.r*.69);
      ripple*=1.-smoothstep(.139,.423,length(fwidth(turn)));
      float fringe=cos(turn*27.4+2.38*trail.g+6.31*grit.r);
      fringe*=1.-smoothstep(.037,.132,size);
      float lee=dot(n.xz,vec2(.933,-.359));
      float swale=cos(air.x*.188+q.r*2.92+.39*trail.r);
      float patches=smoothstep(.291,.663,v.r*.37+q.r*.57+.13*trail.g+.28*lee);
      ripple*=.26+.934*patches;
      float edge=.51+.151*swale+.259*lee-.092*ripple-.033*fringe;
      float vein=dot(trail,vec4(.43,.35,.16,.06))+.16*swale;
      float drift=edge+.41*(vein-.5)+.31*(rubble.x-.5);
      float crust=smoothstep(.66,.773,.43*rubble.x+.36*rubble.y+.21*grit.z+.13*vein);
      vec3 ore=mix(vec3(.248,.112,.071),vec3(.365,.173,.097),smoothstep(.37,.61,vein));
      vec3 dunes=mix(ore,vec3(.667,.304,.121),smoothstep(.065,.963,drift));
      dunes*=.91+.19*q.y+.29*(grit.g-.5)-.291*crust;
      loam=mix(loam,dunes,sand*.981);
      diffuseColor.rgb*=loam*(.75+.19*grit.x+.21*grit.y+.14*grit.a);
      float soil=.128*q.y-.0181*ripple+.031*trail.y-.0022*fringe+.0161*crust;
      float relief=mix(.115*strataBand+.36*split+.069*v.z-.096*fault+.061*ledge,soil,sand)+dot(grit,vec4(.076,.028,.011,.004));
    `).replace('#include <normal_fragment_maps>',/*glsl*/`
      #include <normal_fragment_maps>
      // Differential of the height field along the two tangent directions.
      vec3 across=-dFdx(vViewPosition),up=-dFdy(vViewPosition);
      vec3 U=cross(up,normal),V=cross(normal,across);
      vec3 grad=(U*dFdx(relief)+V*dFdy(relief))/max(.000001,dot(across,U));
      normal=normalize(normal-grad/(1.+.53*length(grad)));
    `)
  }
  return site.material(material)
}

export function* canyon(site:Site,shade:(pins:Pin[],w:number,h:number)=>void,lots:ReturnType<typeof oreFields>){
  const sand=sandstone(site)
  const ground=yield* erode(lots)
  site.root.add(yield* strips(ground.grid,sand,ground.nx,'Wind-carved plateau'))
  yield
  const shadows:Pin[]=[]
  for(const [index,{x,z,seed,size}] of archedPasses.entries()){
    if(index%2===1)yield
    const rock=new T.Mesh(arch(seed),sand)
    rock.name='Sandstone bridge'
    rock.position.set(x,elevation(z),z)
    rock.scale.setScalar(size)
    rock.castShadow=rock.receiveShadow=true
    site.root.add(rock)
    for(const sign of [-1,1])if(x+sign*30*size>0)shadows.push(pin(x+sign*30*size,0,z))
  }
  shade(shadows,43,38)
  yield
  const formations:Pin[][]=profiles.map(()=>[])
  const bases:Pin[]=[]
  for(const {x,y,z,yaw,r,h,depth,tint,style,far} of escarpments(ground)){
    const p=pin(x,y,z,yaw,[r,h,depth],new T.Color().setScalar(tint))
    formations[style].push(p)
    if(!far&&x>0)bases.push(p)
  }
  for(const [i,pins] of formations.entries()){
    if(i%2===0)yield
    scatter(site,'Sedimentary spire',tableRock(i,true),sand,pins,{far:142,cast:true})
    scatter(site,'Distant spire',tableRock(i,false),sand,pins,{near:142,far:708})
  }
  shade(bases,47,44)
  yield
  const rng=new Rng(816740)
  const loops=surveys()
  const gr=Array.from({length:3},()=>[] as Pin[])
  const small:Pin[]=[]
  for(const {i,a,b} of blocks())for(let j=0;j<31;j++){
    if(j===0&&(i-57)%8===0&&i>57)yield
    const left=j%2===0
    const x=left?-rng.range(12.6,32):rng.pick([17,132,174])+rng.range(-.5,4.5)
    const z=rng.range(a+6,b-6)
    const radius=rng.range(.21,1.85)
    for(let s=0;s<5;s++){
      const r=radius*(s?1/(s+1):1)
      const dx=x+rng.range(-2,2),dz=z+rng.range(-2,2)
      if(loops.some(q=>!clearTrack(q,dx,dz,1.48*r)))continue
      if(lots.some(q=>Math.abs(q.z-dz)<15&&Math.hypot(q.x-dx,q.z-dz)<9*q.size+1.41*r))continue
      const floor=Math.max(dx<-12.4?-Infinity:elevation(dz)+.17,ground.height(dx,dz))
      const k=pin(dx,floor-.21*r,dz,rng.range(0,6),
        [r,r*rng.range(.4,1.03),r*rng.range(.78,1.33)],new T.Color().setScalar(rng.range(.28,.89)))
      rng.pick(gr).push(k)
      if(!s&&dx>-12.4&&r>.85)small.push(k)
    }
  }
  for(const [i,pins] of gr.entries()){
    const g=new T.IcosahedronGeometry(1,i===2?1:0)
    const p=g.attributes.position
    for(let k=0;k<p.count;k++){
      const x=p.getX(k),y=p.getY(k),z=p.getZ(k)
      const m=.69+.58*noise2(i+26*x+2*y,52*z)
      p.setXYZ(k,x*m,y*m,z*m)
    }
    g.computeVertexNormals()
    scatter(site,'Scree',g,sand,pins,{far:126,cast:true})
  }
  shade(small,5.4,5.4)
  return ground
}
