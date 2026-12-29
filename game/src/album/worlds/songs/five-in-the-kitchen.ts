import * as T from 'three'
import {halos} from '../air'
import {cat} from '../animals'
import {apartments} from '../buildings'
import {silk} from '../fabric'
import {banks,orchard} from '../flora'
import {rod,stem,surface,triangle,twig} from '../forms'
import {cup,shade} from '../hearth'
import {drape,interludes} from '../interludes'
import {vapour} from '../mist'
import {pigment} from '../pigment'
import {radiator} from '../rooms'
import {across,tilt,type Pin,type Place,type V,type World} from '../world'

const copper=0xb47449,gold=0xffb748,cream=0xffdfaa,teal=0x368483,milk=0xf8eace
const orange=0xe43c26,ink=0x282336,wine=0x8c2e36,azure=0x3686be
const grey=(w:World)=>w.cue(29.713,33.91)-w.cue(58.51,65.517)+w.cue(129.939,142.417)
const light=(w:World)=>.731+.791*w.cue(65.47,69.131)-.831*w.cue(123.731,128.91)
const lift=(w:World)=>w.cue(65.39,71.193)
const gust=(w:World)=>.47+.39*lift(w)+w.cue(105.97,110.31)
const tear=(w:World)=>w.cue(110.81,113.13)

/** A tint change local to the houses and kitchen fittings. Preserve
 * the saturated ticket as the morning light leaves the buildings. */
function drainage(w:World,start:number){
  const veil={value:0},painted=new Set<T.Material>()
  for(const obj of w.site.root.children.slice(start)){
    if(!(obj instanceof T.Mesh))continue
    const mat=obj.material
    if(!(mat instanceof T.MeshLambertMaterial||mat instanceof T.MeshBasicMaterial)||painted.has(mat))continue
    painted.add(mat)
    const previous=mat.onBeforeCompile,key=mat.customProgramCacheKey()
    mat.customProgramCacheKey=()=>key+'-album-silver-1'
    mat.onBeforeCompile=(shader,renderer)=>{
      previous.call(mat,shader,renderer)
      Object.assign(shader.uniforms,{veil})
      shader.fragmentShader='uniform float veil;\n'+shader.fragmentShader.replace('#include <tonemapping_fragment>',/*glsl*/`
        float silver=dot(gl_FragColor.rgb,vec3(.213,.715,.072));
        gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(silver),veil);
        #include <tonemapping_fragment>
      `)
    }
  }
  const L=w.site.light
  const colours=[L.zenith,L.horizon,L.glow,L.ambient,L.fog,L.ground,L.sun]
  const neutral=new T.Color()
  w.play(w=>{
    veil.value=grey(w)
    for(const c of colours)c.lerp(neutral.setScalar(.213*c.r+.715*c.g+.072*c.b),veil.value)
  })
}

function kitchen(w:World,pins:Pin[]){
  w.piece('Kitchen before dawn',pins,(b,l)=>{
    b.box(34.371,5.931,9.31,teal,[0,2.391,-2.731])
    b.box(35.317,.731,12.717,cream,[0,5.317,.93])
    b.box(34.931,.319,12.319,copper,[0,4.913,.93])
    for(const s of [-1,1]){
      b.box(1.271,17.831,2.319,teal,[s*15.917,14.317,-3.931])
      b.box(.317,16.391,2.497,cream,[s*15.39,14.317,-3.913])
      for(let j=0;j<5;j++){
        const y=5.913+j*4.117
        b.box(4.919,.317,.731,milk,[s*13.317,y,-3.971])
        b.box(.71,16.391,.591,milk,[s*11.017,14.17,-3.971])
      }
      radiator(b,8.917*s,.371,2.217,5.317,milk)
      cup(b,s*5.713,5.731,5.37,3.717,s>0?gold:azure)
      for(let j=0;j<7;j++){
        const x=s*(1.317+j*1.717)
        b.box(.19,.141,.291,teal,[x,5.371,7.317],tilt(.71))
      }
    }
    b.box(34.371,1.113,3.917,cream,[0,22.671,-3.917])
    b.box(34.971,.491,4.31,teal,[0,23.239,-3.917])
    rod(b,[-17.37,22.137,-1.619],[17.37,22.137,-1.619],.183,copper)
    for(const s of [-1,1])b.ball(.479,gold,[s*17.391,22.137,-1.619],1,11)
    shade(b,l,-12.913,5.717,4.137,3.617,cream)
  },{far:167,pigment:pigment(w,'wood'),emission:w.lens(light)})
  for(const s of [-1,1]){
    const curtain=silk(w,16.137,w=>.93*gust(w),true)
    w.piece('Striped linen '+s,pins,b=>{
      const fold=(u:number,v:number):V=>[s*(.591-8.71*u),-v*(16.137+.319*Math.sin(13.371*u)),.713*Math.sin(43.53*u)]
      surface(b,s>0?teal:azure,71,13,fold,1.317)
      for(const q of [.091,.131,.813,.871,.917])surface(b,milk,71,1,(u,v)=>{
        const [x,y,z]=fold(u,q+.017*v)
        return [x,y,z+.071]
      })
      for(let j=0;j<7;j++)b.torus(.331,.079,gold,[-s*1.251*j,0,0],[0,Math.PI/2,0])
    },{far:167,cast:false,pigment:curtain,motion:(w,o)=>{
      const d=tear(w)
      o.position.set(s*15.71,22.137-15.517*d,-1.61+d*2.13)
      o.scale.y=1-.961*d
      o.scale.x=.97-.391*lift(w)+.43*d
    }})
  }
  vapour(w,'Tea cooling on the sill',[-1,1].flatMap(s=>w.offset(pins,s*5.71,8.191,5.37)),milk,2.71,5.913,.291)
}

/** A single rectangular fare ticket. Each half consists of three
 * rigid facets. The corners tuck underneath, the spine rises, then
 * the wings spread. All six pivots coincide at the future nose. */
function ticket(w:World,pins:Pin[]){
  const material=pigment(w,'cloth')
  material.emissive.set(0x702019)
  const length=14.971,half=4.191,spine=1.831
  const q=new T.Quaternion(),X=new T.Vector3(1,0,0)
  const sail=(w:World,o:T.Object3D)=>{
    const d=w.cue(31.91,44.97),up=lift(w),off=w.cue(126.917,155.31)
    const t=w.t
    const a=.117*t+1.13
    const x=7.41+up*(3.371*Math.sin(a)+off*7.731)
    const y=13.717+.719*Math.cos(a)+up*(2.137+.931*Math.cos(t*.471)+17.317*off)
    const z=3.719+2.719*d+up*(2.31+1.173*Math.sin(t*.531)+3.317*off)
    o.position.set(x,y,z)
    o.rotation.set(-.39-.739*d+.217*Math.sin(t*.617),-.079+up*.37*Math.sin(.217*t),.131+.191*Math.cos(t*.419),'YZX')
  }
  for(const s of [-1,1]){
    const inner:V=[-length,s*spine,0],edge:V=[-length,s*half,0],toe:V=[-half,s*half,0]
    const nose:V=[0,0,0],spineTip:V=[-length,0,0],tip:V=[0,s*half,0]
    const side=new T.Vector3(-length,s*spine,0).normalize()
    const corner=new T.Vector3(-1,s,0).normalize()
    for(const group of [0,1,2]){
      w.piece('Ticket fold '+s+' '+group,pins,(b,l)=>{
        if(group===0){
          triangle(b,orange,nose,spineTip,inner,1.317)
          rod(l,spineTip,nose,.053,cream)
          for(let j=0;j<17;j++){
            const x=-length+.29+j*.391
            b.box(j%3?.173:.061,.691,.131,ink,[x,s*.617,0])
          }
        }else if(group===1){
          triangle(b,orange,nose,inner,toe,1.371)
          triangle(b,orange,inner,edge,toe,1.371)
          rod(l,nose,inner,.061,cream)
          rod(l,edge,toe,.073,cream)
          b.box(6.917,.217,.091,cream,[-10.391,s*3.41,0])
          b.box(4.917,.213,.139,wine,[-11.291,s*2.731,0])
          for(let j=0;j<3;j++)l.ball(.317,j%2?gold:milk,[-7.713+j*.971,s*2.619,.071],[1,1,.231],9)
        }else{
          triangle(b,gold,nose,tip,toe)
          rod(l,tip,nose,.083,milk)
          rod(l,tip,toe,.083,milk)
          stem(b,orange,t=>[-1.017+.617*Math.cos(6.283*t),s*(3.017+.617*Math.sin(6.283*t)),.091],.091,21)
        }
      },{far:167,pigment:material,emission:w.lens(light),motion:(w,o)=>{
        sail(w,o)
        const bend=w.cue(30.113,39.719)
        o.quaternion.multiply(q.setFromAxisAngle(X,1.379*s*bend))
        if(group)o.quaternion.multiply(q.setFromAxisAngle(side,1.157*s*w.cue(34.17,43.91)))
        if(group===2)o.quaternion.multiply(q.setFromAxisAngle(corner,s*3.091*w.cue(24.317,29.71)))
      }})
    }
  }
}

function laundry(w:World){
  // Put the cloth in the gap beside the trees. Leave the view across
  // the courtyard to the bright ticket open above and to the right.
  const pins=interludes(w,p=>[11.146+.57*Math.cos(p.phase),p.sign*(13.133+.97*Math.sin(p.phase)),-.31+.171*Math.cos(p.phase)])
  const y=2.231,z=.541,bar=.058,step=.219,width=1.441
  const cloths=[[-.821,1],[.79,.79]]
  w.piece('Drying frame',pins,(b,l)=>{
    for(const s of [-1,1]){
      const x=s*2.091
      for(const k of [-1,1]){
        const at=x+.061*k
        twig(b,copper,[at,.051,-.773*k],[at,y,z*k],.057,.057,8,1.83)
        b.cyl(.079,.087,.133,teal,[at,.061,-.773*k],undefined,7,1.71)
        b.ball(.091,cream,[at,y,z*k],1,6,1.37)
      }
      const hinge=.051+(y-.051)*.773/(.773+z)
      b.cyl(.093,.093,.297,ink,[x,hinge,0],across,8)
      l.cyl(.059,.059,.317,gold,[x,hinge,0],across,8)
      twig(b,teal,[-2.313,y,z*s],[2.313,y,z*s],bar,bar,9,2.17)
      twig(b,copper,[-2.103,.431,.544*s],[2.103,.431,.544*s],.039,.039,7,1.93)
      twig(l,milk,[-2.173,y+.049,z*s],[2.173,y+.049,z*s],.021,.021,5,.87)
    }
    // Wooden jaws straddle the rail. One spare peg hangs on the right.
    function clip(x:number){
      for(const s of [-1,1]){
        const shoulder:V=[x,y+.069,z+s*.093]
        twig(b,cream,[x,y-.111,z+s*.081],shoulder,.027,.037,5,1.93)
        twig(b,cream,shoulder,[x,y+.271,z-s*.069],.037,.029,5,1.93)
      }
      b.cyl(.047,.047,.133,ink,[x,y+.179,z],across,7)
    }
    for(const [x,scale] of cloths)for(const side of [-1,1])clip(x+.497*side*scale)
    clip(1.795)
  },{cast:false,pigment:pigment(w,'wood'),emission:w.lens(w=>.29+.17*light(w))})

  const [large,small]=cloths.map(([x,scale])=>w.offset(pins,x,y,z+bar,scale))
  const cotton=pigment(w,'cloth')
  cotton.emissive.setHex(0x141618)
  drape(w,'Striped tea towels',large.flatMap((p,i)=>[p,small[i]]),{
    length:step,stripes:[milk,teal,milk,milk,azure,milk],pigment:cotton,
    band:b=>{
      // Dyed warp over horizontal stripes. Let the small puckers
      // flatten at every joining edge even at full extension.
      const weave=(u:number,v:number):V=>[width*(u-.5),-step*v,.033*Math.sin(Math.PI*v)*Math.sin(u*17.31)]
      surface(b,0xfff6df,14,2,weave,2.19)
      for(const k of [.083,.139,.831,.887])surface(b,0x448d9b,1,2,(u,v)=>{
        const p=weave(k+.039*u,v)
        p[2]+=.011
        return p
      },1.67)
    },
    fringe:b=>{
      surface(b,teal,13,1,(u,v)=>[width*(u-.5),-v*(.079+.013*Math.cos(21*u)),0],2.31)
      for(let j=0;j<21;j++){
        const x=width*(j/21-.5)
        triangle(b,milk,[x,-.061,0],[x+width/21,-.061,0],[x+.043,-.129-.021*Math.sin(j),.017],2.17)
      }
    },
    angle:(w,f,j,item)=>{
      if(w.reduced)return .127
      const t=w.t,a=1.79*t+f-.53*j+.91*(item%2)
      const ripple=.41+.41*Math.sin(a)+.17*Math.cos(3.15*t-.81*j+f)
      return .028+(j/6)**.71*(.24+(.26+.7*gust(w))*ripple)
    },
  })
}

export const kitchenFive:Place={
  number:110,id:'znayesh-briz',name:'Five in the Kitchen',accent:'#ff924e',duration:171.004,
  description:'An orange fare ticket folds itself into a glider at a kitchen window as colour drains from the city.',
  setting:{
    light:[[0x221c47,0x9a5279,0x553859,0xea6a39,.831,.139],[0x3b7b92,0xffb46b,0xcc8261,0xffb339,.37,.219],
      [0x3a393f,0xc6bebb,0x857e83,0xffbe81,.77,.137]],ground:['paving',0x373542,0x655965],horizon:['city',0x262634,0x555568],
    sky:'sun',disc:.091,air:'seeds',lamps:'arc',wet:.853,haze:4.171,bearing:1.397,overcast:.317,changes:[.307,.401,.731,.847],
  },
  *build(w){
    const sites=w.row(p=>p.feature()&&p.at(39.731,p.sign*13.391,1,-.217,p.outer?.113:-.113))
    const start=w.site.root.children.length
    kitchen(w,sites)
    yield
    apartments(w,w.row((p,r)=>!p.feature()&&p.at(41.731,p.sign*3.117,r.range(.83,1.417),-.291)),
      {wall:0xeb6641,band:teal,trim:cream,pane:gold,bays:7,floors:8,power:light,balconies:true})
    orchard(w,banks(w,1,1.1,13.13).filter((_,i)=>i%3===2),copper,[teal,azure,gold],orange)
    laundry(w)
    drainage(w,start)
    ticket(w,sites)
    cat(w,w.offset(sites,10.031,5.713,4.771,2.13),ink,cream,azure,lift)
    halos(w,w.offset(sites,-12.913,12.417,4.731),gold,13.17,11.871,.437,light)
    w.glow(w.offset(sites,0,9.31,6.719),gold,24.317,w=>1.719*light(w))
    w.clouds(w=>.63-.47*lift(w)+.71*w.cue(121.31,125.419))
    w.play(w=>{
      w.brush.breeze.value=gust(w)
      w.brush.sparks.value=.417+.417*gust(w)
    })
  },
}
