import type {Object3D} from 'three'
import {pane} from '../buildings'
import {banks,orchard,reeds} from '../flora'
import {boulder,leaf,stem,surface,triangle,twig,wire} from '../forms'
import {mist} from '../mist'
import {pigment} from '../pigment'
import {type Pin,type Place,type World} from '../world'

const roof=0x283043,wood=0x523e3b,paint=0x706360,cream=0xb2a89d,white=0xaec9d1,blue=0x497c93,amber=0xffbb71
const first=(w:World)=>w.cue(19.09,29.397)
const second=(w:World)=>w.cue(38.99,49.197)
const gap=(w:World)=>1.771*first(w)+3.19*second(w)
const light=(w:World,s:number)=>.003+1.037*(1-w.cue(21.79+(s+1)*10,26.93+(s+1)*10))
const split=(t:number)=>.617*Math.cos(t*13.117)+.431*Math.cos(t*21.671)+.219*Math.sin(t*41.79)

function bank(w:World,sites:Pin[],s:number){
  const glaze=pigment(w,'foil'),compile=glaze.onBeforeCompile
  glaze.customProgramCacheKey=()=>'album-river-thaw'
  glaze.onBeforeCompile=(shader,r)=>{
    compile.call(glaze,shader,r)
    Object.assign(shader.uniforms,{passage:w.brush.passage})
    shader.fragmentShader='uniform float passage;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',/*glsl*/`
      vec2 uv=swatch.xz*vec2(.119,.057);
      vec3 veins=texture2D(field,uv+grainFine.rb*.019).rgb;
      float distanceToSeam=abs(veins.g-.43);
      float seam=1.-smoothstep(.013,.043+.19*fwidth(distanceToSeam),distanceToSeam);
      float recede=smoothstep(.31,.81,passage);
      float ice=smoothstep(-.13,.63,swatch.y)*(1.-seam*.47);
      vec3 base=mix(vec3(.017,.073,.091),vec3(.131,.197,.237),ice);
      outgoingLight+=base*(.79+.41*rock.g)*(1.-recede*.63);
      outgoingLight*=1.-seam*recede*.53;
      #include <opaque_fragment>
    `)
  }
  const move=(w:World,o:Object3D)=>{
    const flow=gap(w)
    o.position.set(s*flow,.057*Math.sin(.73*w.t+s*first(w)),s*flow*.413)
    o.rotation.set(.01*Math.sin(w.t*.493),s*.023*flow,s*.013*first(w)*Math.sin(.293*w.t))
  }
  w.piece('Drifting bank '+s,sites,b=>{
    // The two ice edges use exactly the same 33 fracture points.
    const edge=(t:number)=>split(t)+.013*s
    const outside=(t:number)=>s*(13.31+1.071*Math.cos(19.13*t)+.57*Math.sin(t*37.39))
    const along=(t:number)=>(t-.5)*16.91
    surface(b,white,6,32,(u,t)=>[edge(t)*(1-u)+outside(t)*u,.813,along(t)])
    for(const curve of [edge,outside])surface(b,blue,2,32,(u,t)=>[curve(t),.813-u*2.71,along(t)])
    for(const t of [0,1])surface(b,blue,6,2,(u,v)=>[edge(t)*(1-u)+outside(t)*u,.813-v*2.71,along(t)])
    for(let j=0;j<17;j++){
      const t=(j+.31)/17
      boulder(b,j%2?white:blue,[outside(t),.237,along(t)],[.731,.79,.841],137+j,7)
    }
    for(let i=0;i<13;i++){
      const t=i/12,x=s*(6.739-t*5.171),z=3.719+1.731*t+.173*(i%2?1:-1)
      b.ball(.191,0x365462,[x,.813,z],[1.31,.057,.71],7)
    }
  },{far:179,pigment:glaze,motion:move})
  w.piece('House on the ice '+s,sites,(b,l)=>{
    const x=s*6.737
    b.box(8.11,5.391,6.919,s<0?paint:0x56646c,[x,3.39,-.671])
    for(let j=0;j<19;j++)b.box(8.111,.137,.131,wood,[x,.93+j*.279,2.837])
    for(const d of [-1,1]){
      const z=-.671+d*3.459
      triangle(b,paint,[x-4.053,6.03,z],[x+4.053,6.03,z],[x,9.239,z])
      b.box(5.937,.273,7.839,roof,[x+d*2.291,7.491,-.671],[0,0,-d*.673])
      b.box(5.941,.137,7.853,white,[x+d*2.291,7.739,-.671],[0,0,-d*.673])
      b.box(.271,5.57,7.03,wood,[x+d*3.971,3.373,-.671])
      pane(b,l,x+d*2.391,3.719,2.957,1.61,1.97,cream,amber,true,1.31)
      for(const k of [-1,1])b.box(.347,2.171,.119,roof,[x+d*2.391+k*1.093,3.719,3.019])
      for(let j=0;j<2;j++){
        b.box(.271,1.871,1.531,cream,[x+d*4.071,3.61,-2.391+j*3.131])
        l.box(.271,1.671,1.319,amber,[x+d*4.093,3.61,-2.391+j*3.131])
        b.box(.237,1.719,.113,wood,[x+d*4.131,3.61,-2.391+j*3.131])
      }
    }
    b.box(1.613,3.19,.237,wood,[x,2.531,2.971])
    pane(b,l,x,3.139,3.13,.821,.83,cream,amber)
    pane(b,l,x,7.211,2.891,1.193,1.259,wood,amber)
    b.box(1.131,.13,.137,cream,[x,1.91,3.153])
    b.ball(.093,cream,[x+s*.517,2.131,3.159],1,7)
    b.box(2.31,.231,1.13,roof,[x,.921,3.371])
    b.box(1.091,3.713,1.09,wood,[x+2.117*s,8.231,-1.771])
    b.box(1.259,.137,1.19,white,[x+2.117*s,10.13,-1.771])
    const post=s*10.971
    twig(b,wood,[post,.771,4.713],[post,10.917,4.731],.179,.137,7)
    b.box(2.31,.169,.17,wood,[post,10.317,4.713])
    wire(b,[post,10.319,4.71],[x,7.973,2.917],.041,roof,1.19)
    stem(b,roof,t=>[post-s*1.11+s*.413*Math.sin(t*5.17),10.317-7.917*t,4.713+.91*t],.051,19,5)
  },{far:179,pigment:pigment(w,'wood'),emission:w.lens(w=>light(w,s)),motion:move})
}

export const betweenBanks:Place={
  number:82,id:'joker-james-mezhdu',name:'Between Banks',accent:'#92bacc',duration:62.143,
  description:'A thaw opens a channel between two houses as the lights go out on opposite banks.',
  setting:{
    light:[[0x0b1529,0x45566b,0x2b3849,0x8599b7,.971,.131],[0x172337,0x837f77,0x434956,0xb09e8f,.817,.217],
      [0x162738,0x5b737e,0x394958,0x8298a9,.923,.139]],ground:['river',0x0e1929,0x162e3b],horizon:['shelf',0x152435,0x375369],
    sky:'moon',air:'snow',lamps:'mast',haze:6.11,wet:.793,bearing:1.119,overcast:.771,changes:[.313,.481,.617,.893],
  },
  *build(w){
    const sites=w.grade(w.row(p=>p.feature()&&p.at(29.139,p.sign*9.731,1,-.37,p.outer?.113:-.113)))
    for(const s of [-1,1])bank(w,sites,s)
    yield
    const banks0=w.row((p,r)=>!p.feature()&&p.at(32.11,p.sign*9.73,r.range(1.11,1.79),-.47))
    w.piece('Low banks of snow',banks0,b=>{
      boulder(b,0x627980,[0,-1.391,0],[13.73,2.519,7.137],6278,13)
    },{far:183,pigment:pigment(w,'snow')})
    orchard(w,banks0,wood,[],undefined,true)
    reeds(w,banks(w,3),[wood,roof,paint],0x768483)
    w.piece('Black leaves',sites.flatMap(p=>Array(31).fill(p)),b=>{
      leaf(b,0x141924,[0,0,0],[.93,.171,.517],.231,.191,.157)
    },{far:137,cast:false,motion:(w,o,f,i)=>{
      const j=i%31,s=j%2?1:-1
      const start=w.seconds<45?29.413:49.31
      const k=w.cue(start+.11*j,start+4.781+.09*j)
      o.position.set(2.13*Math.cos(f+j)+s*7.73*(1-k),13.317-13.319*k+.31*Math.sin(f)*k,6.71*Math.cos(j*2.39996))
      o.rotation.set(.13*Math.sin(f+j),w.t*.47+f,k*5.97)
      o.scale.setScalar(k*(1-w.cue(start+8.31,start+11.71)))
    }})
    mist(w,0x87939b,.57,w=>.31+.379*second(w),7.19)
    w.play(w=>{w.brush.sparks.value=1-.87*first(w)+.391*second(w)})
  },
}
