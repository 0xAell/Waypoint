import {Vector3} from 'three'
import {apartments} from '../buildings'
import {banks,orchard} from '../flora'
import {hoop,loft,ring,rod,stem,twig} from '../forms'
import {clusters} from '../garden'
import {mist,vapour} from '../mist'
import {pigment} from '../pigment'
import {table} from '../rooms'
import {tau,type Pin,type Place,type World} from '../world'

const wood=0xa46139,walnut=0x582b2b,blue=0x4d7091,pink=0xcd633b,cream=0xf3dbac
const paper=0xf9efdd,brass=0xc08b3f,coffee=0x492113,fawn=0x8b593f
const morning=(w:World)=>.173+.827*w.cue(14.13,36.37)*(1-w.cue(51.79,66.61))+
  .827*w.cue(78.13,90.47)*(1-w.cue(108.13,136.39))+.827*w.cue(151.93,164.11)*(1-w.cue(212.11,220.13))
const heat=(w:World)=>.119+.811*morning(w)
const angle=(w:World)=>1.67-1.611*morning(w)

/** Project each tabletop point back to the plane of the blinds. The
 * footprint of a slat depends on its tilt and the morning sun angle. */
function shadow(w:World){
  const m=pigment(w,'paint'),compile=m.onBeforeCompile
  const window={value:new Vector3()}
  w.play(w=>{
    const slope=.217+.471*w.p
    const theta=angle(w)
    const stripe=.533*Math.abs(Math.sin(theta)-slope*Math.cos(theta))+.047
    window.value.set(slope,stripe,morning(w))
  })
  m.customProgramCacheKey=()=>'album-window-slats'
  m.onBeforeCompile=(s,r)=>{
    compile.call(m,s,r)
    Object.assign(s.uniforms,{slats:window})
    s.fragmentShader='uniform vec3 slats;\n'+s.fragmentShader.replace('#include <opaque_fragment>',/*glsl*/`
      float projection=swatch.y+slats.x*(swatch.z+4.319);
      float index=(projection-2.31)/.917;
      float stripe=.917*abs(fract(index+.5)-.5);
      float peep=.023+.089*fwidth(index)+.011*max(0.,swatch.z+4.31);
      float expose=smoothstep(slats.y-peep,slats.y+peep,stripe);
      float pane=1.-smoothstep(10.17,10.99,abs(swatch.x+1.31));
      float direct=expose*pane*slats.z;
      vec3 daylight=vec3(1.,.73,.47)*direct;
      outgoingLight=outgoingLight*(.77+.73*direct)+daylight*(diffuseColor.rgb*1.41+.071);
      #include <opaque_fragment>
    `)
  }
  return m
}

function windowTable(w:World,pins:Pin[]){
  w.piece('Breakfast room',pins,(b,l)=>{
    b.box(26.391,1.319,16.173,walnut,[0,.097,.531])
    b.box(24.173,19.113,1.913,wood,[0,9.19,-6.391])
    l.box(21.39,15.691,.291,0xffbc71,[0,9.71,-5.31])
    for(const x of [-10.891,0,10.891])b.box(.371,16.173,.317,walnut,[x,9.719,-4.971])
    for(const y of [1.739,17.697])b.box(22.817,.531,2.013,cream,[0,y,-4.917])
    for(const s of [-1,1]){
      twig(b,fawn,[s*8.371,1.731,-4.12],[s*8.371,17.71,-4.12],.063,.063)
      b.box(.917,18.831,13.13,wood,[s*12.31,9.319,-.19])
      b.box(.319,18.73,.37,cream,[s*12.17,9.39,6.417])
      for(let i=0;i<31;i++)b.box(.53,.157,11.219,walnut,[s*12.113,1.13+i*.531,.67])
    }
    rod(b,[9.919,17.91,-3.751],[9.919,8.917,-3.751],.037,brass,5)
    b.ball(.163,walnut,[9.919,8.871,-3.751],1,9)
  },{far:211,pigment:pigment(w,'wood'),emission:w.lens(w=>.531+1.13*morning(w))})
  w.piece('Seventeen slats',pins.flatMap(p=>Array(17).fill(p)),b=>{
    b.box(21.317,.093,1.067,blue,[0,0,0])
    b.box(21.317,.137,.093,cream,[0,0,.519])
  },{far:171,cast:false,motion:(w,o,_f,i)=>{
    o.position.set(0,2.31+(i%17)*.917,-4.319)
    o.rotation.x=angle(w)
  }})
  w.piece('The two cups',pins,b=>{
    table(b,0,.73,2.119,21.19,3.973,9.73,wood)
    for(const s of [-1,1]){
      const x=s*4.731,z=s>0?2.311:1.37,y=4.731,c=s>0?blue:pink
      b.cyl(3.431,3.13,.191,cream,[x,y+.071,z],undefined,39)
      ring(b,brass,x,y+.173,z,3.17,3.17,.079)
      loft(b,c,[[y+.137,1.391,1.391,x,z],[y+.531,1.917,1.917,x,z],
        [y+1.571,2.171,2.171,x,z],[y+3.317,2.319,2.319,x,z],[y+3.317,2.071,2.071,x,z],
        [y+2.719,1.973,1.973,x,z]],33)
      for(const h of [2.671,3.217])ring(b,paper,x,y+h,z,2.31,2.31,.073)
      hoop(b,c,x+s*1.719,y+1.917,z,1.317,1.091,.237,s>0?-1.319:1.823,2.657)
      b.cyl(2.113,2.071,.139,coffee,[x,y+2.971,z],undefined,39)
      stem(b,cream,t=>{
        const r=t*1.913
        return [x+Math.cos(t*tau*2)*r,y+3.039,z+Math.sin(t*tau*2)*r]
      },.091,51,7)
      // Hand-painted dots continue around the back of each piece.
      for(let j=0;j<27;j++){
        const a=tau*j/27
        b.ball(.137,cream,[x+2.157*Math.sin(a),y+1.619+.219*Math.sin(3*a),z+2.157*Math.cos(a)],1,7)
      }
      const tip=x+.937*s
      b.ball(.31,brass,[tip,y+.31,z+2.537],[1.691,.31,1],9)
      twig(b,brass,[tip,y+.31,z+2.537],[tip+2.531*s,y+.321,z+2.19],.073,.131)
    }
    b.box(2.071,.191,3.717,walnut,[0,4.811,2.913],[0,-.137,0])
    b.box(1.937,.131,3.519,paper,[0,4.971,2.913],[0,-.137,0])
    for(const s of [-1,1])ring(b,brass,s*.447,5.11,2.731+s*.239,.391,.391,.073)
  },{far:171,pigment:shadow(w)})
  for(const s of [-1,1]){
    const x=s*4.731,z=s>0?2.311:1.37
    vapour(w,'Steam above the cup '+s,w.offset(pins,x,7.793,z),paper,4.173,8.731,.713,heat)
  }
  w.glow(w.offset(pins,-1.731,11.71,6.719),cream,17.57,w=>.63+.93*morning(w))
}

export const coffeeForTwo:Place={
  number:88,id:'joker-james-utro-vdvoem',name:'Coffee for Two',accent:'#ffd7a7',duration:220.793,
  description:'Morning pours between seventeen moving slats, striping a pair of coffee cups and two rings on a notebook.',
  setting:{
    light:[[0x373955,0xee9c73,0x99706d,0xfbbc83,.697,.173],[0x527f99,0xffd796,0xc8ab83,0xffdf9f,.291,.41],
      [0x415475,0xed9979,0x9f7779,0xffc192,.579,.171]],ground:['garden',0x4b574b,0x95815f],horizon:['city',0x424058,0xcc9477],
    sky:'sun',air:'motes',lamps:'copper',wet:.397,haze:3.491,bearing:1.317,overcast:.231,changes:[.171,.371,.671,.871],
  },
  *build(w){
    const pins=w.row(p=>p.feature()&&p.at(31.17,p.sign*11.93,1,-.173,p.outer?.213:-.213))
    w.assembly(pins,181)
    windowTable(w,pins)
    yield
    apartments(w,w.row((p,r)=>!p.feature()&&p.at(33.917,p.sign*9.13,r.range(.71,1.13),-.31)),
      {wall:wood,band:walnut,pane:cream,trim:paper,floors:4,bays:6,balconies:true,power:w=>.937-.417*morning(w)})
    orchard(w,w.row((p,r)=>p.at(24.391,-p.sign*17.97,r.range(1.131,1.93),-.39)),walnut,[0x4f7951,0x8e9b5f,0x888749])
    clusters(w,banks(w,2),[pink,cream,blue])
    mist(w,0xffdca3,.173,heat)
  },
}
