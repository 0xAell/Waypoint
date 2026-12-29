import * as T from 'three'
import {fbm,noise2,smooth} from '../../core/math'
import {elevation,latitude} from '../../manhattan/line'
import {pin} from '../../elsewhere/props'
import {reflect} from '../../elsewhere/film'
import {pigment} from './pigment'
import type {World,Relief} from './world'

const profile:Record<Relief,readonly [foot:number,scale:number,spacing:number]>={
  folds:[57,66,125],spires:[72,139,54],mesa:[86,121,84],sound:[188,44,133],
  city:[178,51,237],islands:[113,53,74],forest:[61,62,94],ridge:[79,138,113],
  dunes:[77,37,116],works:[157,83,158],caldera:[66,143,124],shelf:[109,109,71],
}
function silhouette(form:Relief,n:number,rock:number,k:number){
  switch(form){
    case 'spires':return .15*n+Math.pow(n,3.8)*1.38+.39*rock
    case 'shelf':return .64*Math.floor(n*7)/7+.37*rock
    case 'mesa':return .44*smooth(.39,.49,n)+.54*n+.12*rock
    case 'caldera':return .21*n+.58*Math.abs(Math.sin(.94*k))+.36*rock
    case 'city':case 'works':return n*.51+rock*.23
    case 'sound':case 'islands':return smooth(.35,.59,n)*(.44+rock)-.21
    case 'dunes':return .34*n+.22*rock+.37*Math.sin(k*.93)
    case 'forest':case 'folds':return .68*n+.18*rock+.13*Math.sin(k*.93)
    case 'ridge':return 1.03-1.27*Math.abs(n-.52)-.37*rock+.35*Math.cos(k*1.22)
  }
}

/** At long focal lengths a wall of fog can read like a flat cutout.
 * Let the high ridges see more light, then lose their silhouettes to
 * the sky behind them. Render the three ranges from far to near. */
function mountain(w:World,sand:boolean){
  const m=pigment(w,sand?'paint':'stone')
  const prepare=m.onBeforeCompile
  m.transparent=true
  m.forceSinglePass=true
  m.customProgramCacheKey=()=>'night-album-mountain'
  m.onBeforeCompile=(shader,r)=>{
    prepare.call(m,shader,r)
    shader.fragmentShader=shader.fragmentShader.replace('#include <fog_fragment>',/*glsl*/`
      #ifdef USE_FOG
        float fall=max(.001,length(vViewPosition));
        float height=smoothstep(.019,.441,(location.y-cameraPosition.y)/fall);
        float air=fall*fogDensity*(1.-.26*height);
        float veil=1.-exp(-.57*air*air);
        gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,veil);
        gl_FragColor.a*=1.-smoothstep(.52,1.99,air);
      #endif
    `)
  }
  return m
}

/** Fixed, nested ridgelines run along both avenues and close beyond
 * the turnarounds. All their facets take the visit's real sun. */
export function* relief(w:World){
  const [form,cold,light]=w.setting.horizon
  const [foot,amount,freq]=profile[form]
  const m=mountain(w,form==='dunes')
  const base=new T.Color(cold),rim=new T.Color(light)
  const c=new T.Color()
  const scale=w.setting.scale??1
  const offset=w.rng.range(-1380,1380)
  const open=form==='sound'||form==='islands'
  const spires=form==='spires'
  const steep=form==='mesa'||form==='shelf'
  const snow=form==='ridge'||form==='shelf'
  for(let layer=0;layer<3;layer++){
    const points:number[]=[],rgb:number[]=[],faces:number[]=[]
    const path=layer===0?[0,.11,.24,.37,.49,.54,.67,1]:[0,.24,.38,.55,1]
    for(let side=0;side<4;side++){
      const along=side<2
      const origin=along?-3920:-870
      const length=along?4920:1902
      const count=along?[459,263,156][layer]:[213,124,67][layer]
      const first=points.length/3
      const seed=offset+side*7.53+layer*191.091
      for(let i=0;i<=count;i++){
        const p=i/count
        const t=origin+length*p
        const u=t/(freq*(1+layer*.49))+seed
        const n=fbm(u,.182*seed,4)
        const stone=noise2(4.7*u,seed)
        const profile=silhouette(form,n,stone,u)
        const bank=Math.max(open?-1:.053,profile)
        const height=scale*(1+1.17*layer)*amount*(layer?.113+.86*bank:bank)
        const distance=foot+[0,159,407][layer]+(n-.5)*39
        const ledge=[156,271,402][layer]
        for(let j=0;j<path.length;j++){
          const a=path[j]
          const chips=noise2(11*u,seed+j*.53)
          const fault=j===0?0:1.47*(stone-.5)+1.38*(chips-.5)
          const crest=1-Math.abs(1-2*a)
          const slab=steep?.66*smooth(.18,.43,a)+.34*a:a
          const depth=distance+ledge*slab+fault*9.26
          const crown=Math.max(0,crest)
          const lean=steep?smooth(.061,.31,a)*(1-smooth(.551,.92,a))*(.83+.17*crown)
            :spires?Math.pow(crown,1.39)*(.933+.127*chips):Math.pow(crown,.83)
          const shear=4.91*fault*crest
          const x=side===0?-depth:side===1?163.7+depth:t+shear
          const z=along?t+shear:side===2?latitude(97)-depth:latitude(57)+depth
          const y=elevation(z)-8.4+lean*height+(crest>0?7:0)+fault*crest*11.7
          points.push(x,y,z)
          const snowLine=snow?smooth(.51,.91,height*lean/((1+.93*layer)*amount*scale)+.24*chips):0
          c.lerpColors(base,rim,Math.min(1,.11+.34*lean+.13*n+.31*chips+.57*snowLine))
          c.multiplyScalar(.67+.41*chips+.13*j/path.length)
          rgb.push(c.r,c.g,c.b)
          if(i===count||j===path.length-1)continue
          const k=first+i*path.length+j,r=k+path.length
          faces.push(k,k+1,r,r,k+1,r+1)
        }
      }
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(points,3))
    g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
    g.setIndex(faces)
    g.computeVertexNormals()
    const ridge=new T.Mesh(g,m)
    ridge.renderOrder=-118-layer
    ridge.name='Strata · '+form+' · '+layer
    w.site.root.add(reflect(ridge))
    yield
  }
  if(form==='city'||form==='works')yield* city(w,form==='works',base,rim)
}

/** A second street grid beyond the built lots. Lighted window strips
 * have different floor plans on each of the four sides. */
function* city(w:World,industrial:boolean,base:T.Color,edge:T.Color){
  const {rng}=w
  for(let k=0;k<4;k++){
    const towers=[]
    for(let j=0;j<134;j++){
      const t=rng.range(-3490,633),side=rng.chance(.5)
      const x=side?rng.range(-331,-91):rng.range(278,503)
      const scale=rng.range(.72,1.61)
      towers.push(pin(x,elevation(t),t,rng.range(-.07,.07),[scale,rng.range(.54,1.79),scale]))
    }
    for(const z of [-3270,351])for(let i=0;i<7;i++)
      towers.push(pin(-274+i*97+rng.range(0,79),elevation(z),z+rng.range(-82,81),0,rng.range(.69,1.39)))
    const h=(industrial?27:54)+k*(industrial?7:11)
    const wall=base.clone().lerp(edge,.24+k*.13)
    w.piece('Outer blocks '+k,towers,(b,l)=>{
      b.box(29,h+8,23,wall,[0,h*.5-4,0])
      b.box(25,1.4,20,edge,[0,h+.64,0])
      b.box(14,4.4,11,base,[1,h+2,0])
      if(k===2||industrial){
        b.cyl(1.06,1.32,h*.35,edge,[6,h*1.17,0],undefined,6)
        l.ball(.47,w.accent,[6,h*1.35,0],1,6,1.85)
      }
      for(let y=6;y<h-1;y+=4.73){
        const a=rng.int(0,2)
        for(const side of [-1,1]){
          if(rng.chance(.71))l.box(6.4+a*3.2,1.22,.18,rng.chance(.68)?0xffd795:w.accent,[rng.range(-6,6),y,11.51*side],undefined,.69)
          if(rng.chance(.77))l.box(.18,1.32,5.4+a*3,0xffdfa9,[14.52*side,y,rng.range(-4.5,4.5)],undefined,.36)
        }
      }
    },{far:660,cast:false,receive:false})
    yield
  }
}
