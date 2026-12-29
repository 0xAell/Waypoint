import * as T from 'three'
import {halos} from '../air'
import {cottages} from '../buildings'
import {belt,conifers,fir} from '../flora'
import {hoop,Strokes} from '../forms'
import {bowl,flame,shade} from '../hearth'
import {mist,vapour} from '../mist'
import {pigment} from '../pigment'
import {tau,tilt,up,type Pin,type Place,type World} from '../world'

const paper=0xf8d8a0,pine=0x0d2730,soot=0x301721,vermillion=0xbc2e18
const snow=0xe1ecf7,glow=0xffac43,tones=[0x1a2f3b,0x26454e,0x357061]
const deck=1.595,fold=deck+.153,foot=1.16
// The camera holds one table for 8.75 seconds as the coach moves up
// to 226 m away. Small screens keep 69% of the mesh range, 61% of
// the sprite range. Allow another ten metres for the light offsets.
const portraitRange=335,lightRange=396
const fire=(w:World)=>w.cue(17.53,38.67)*(1-w.cue(46.51,61.73))+w.cue(91.1,111.26)*(1-w.cue(124.49,143.53))
const forest=(w:World)=>w.cue(121.49,130.86)*(1-w.cue(141.31,153.971))
const sleep=(w:World)=>w.cue(51.81,65.01)*(1-w.cue(91.31,102.76))+w.cue(164.34,177.12)
const morning=(w:World)=>w.cue(146.31,161.83)

/** The trees actually grow out of the label. Its copper foil stays
 * flat against the box when the paper forest closes for breakfast. */
function label(w:World,boxes:Pin[]){
  const sun=(w:World)=>.913+.73*fire(w)+.89*forest(w)-.66*morning(w)
  w.piece('Redhead matches · foil and paper label',boxes,(b,l)=>{
    b.box(12.23,8.68,3.71,paper,[-1.86,5.93,-.91])
    b.box(11.87,8.32,.114,vermillion,[-1.86,5.93,.99])
    b.box(11.49,7.974,.113,paper,[-1.86,5.93,1.074])
    b.box(11.147,7.56,.109,0x46727c,[-1.86,5.93,1.151])
    b.box(11.27,1.21,.171,pine,[-1.86,2.689,1.21])
    // A folded paper ledge for the trees, with a narrow red cut edge.
    b.box(11.46,.153,1.732,paper,[-1.86,deck+.0765,1.864])
    b.box(11.46,.057,.014,vermillion,[-1.86,deck+.068,2.732])
    l.cyl(1.873,1.873,.186,0xff7b27,[-1.17,7.329,1.316],up,32,1.71)
    hoop(l,glow,-1.17,7.329,1.43,2.011,2.011,.029,0,tau,1.3,47)
    const ray=new Strokes()
    for(let i=0;i<37;i++){
      const a=tau*i/37
      ray.line([-1.17+2.11*Math.sin(a),7.329+2.11*Math.cos(a),1.44],
        [-1.17+2.331*Math.sin(a),7.329+2.331*Math.cos(a),1.44],.037,.34)
    }
    ray.merge(l,paper,.91)
    const sheet=new Strokes()
    for(let i=0;i<33;i++){
      const x=-7.16+i*.33,h=2.431+1.74*Math.sin(i*.69)+.81*Math.sin(i*2.42)
      sheet.face([x-.41,2.843,1.49],[x+.41,2.843,1.49],[x,3.13+h,1.49])
    }
    sheet.merge(b,pine)
    for(const side of [-1,1]){
      b.box(.14,7.81,3.77,soot,[-1.86+6.11*side,5.921,-.91])
      b.box(11.81,.097,3.813,0x65422e,[-1.86,5.93+side*4.31,-.91])
    }
    b.box(1.23,8.14,3.21,0xe6ad75,[4.74,5.911,-.91])
    b.box(.24,8.19,3.491,paper,[5.32,5.91,-.91])
    for(let i=0;i<13;i++){
      const y=2.51+i*.571
      // Keep the two lowest red heads against the back of the drawer.
      const z=i<2?-1.31-i*.35:-.37+.49*Math.sin(i*7.13)
      b.box(3.86,.219,.204,paper,[4.231,y,z])
      b.ball(.241,vermillion,[6.17,y,z],[1.717,1,1],7)
    }
    const scratches=new Strokes()
    for(let i=0;i<34;i++)for(let j=0;j<8;j++){
      const x=-7.61+.349*i,z=-2.41+.391*j
      scratches.face([x,10.321,z],[x+.171,10.321,z],[x+.086,10.321,z+.261])
    }
    scratches.merge(b,vermillion)
  },{emission:w.lens(sun),pigment:pigment(w,'wood')})
  halos(w,w.offset(boxes,-1.17,7.34,2),glow,13,13,.311,sun,lightRange)
  const trees:Pin[]=[],heat:Pin[]=[]
  for(let k=0;k<11;k++){
    const size=.41+.097*Math.sin(k*2.41)
    trees.push(...w.offset(boxes,-6.51+k*.939,fold+foot*size,1.915,size))
    if(k%3!==1)heat.push(...w.offset(boxes,-6.51+k*.939,2.56,2.321,.73+.27*Math.sin(k*3.84)))
  }
  w.piece('The forest on the box',trees,b=>{
    fir(b,8921,7.94,1.47,pine,[0x102530,0x143c3a,0x1b4a45])
  },{cast:false,motion:(w,o,f,i)=>{
    const h=forest(w)
    o.scale.set(1+1.27*h,1+h*(1.66+.69*Math.sin(f)),.51+2.07*h)
    // Turn the branches around each trunk's foot while all eleven
    // trees slide out towards the street along the paper ledge.
    o.rotation.set(0,.61*Math.floor(i/boxes.length),.047*Math.sin(f+.619*w.t)*h)
    o.position.set(0,foot*o.scale.y,0).applyQuaternion(o.quaternion)
    o.position.y-=foot
    o.position.z+=h*(.657+.141*Math.sin(f))
  }})
  w.glow(w.offset(boxes,-1.71,4.67,4.16),0xff6129,10.71,w=>2.31*fire(w))
  flame(w,heat,w=>fire(w)*1.327,false,lightRange)
}

function breakfast(w:World,boxes:Pin[]){
  w.piece('A spent match and a pine table',boxes,b=>{
    for(let k=0;k<7;k++)b.box(20.67,.37,1.071,k%2?0x784023:0x84482e,[0,1.41,-3.17+1.08*k])
    for(const x of [-8.74,8.74])for(const z of [-2.47,2.47])b.box(.86,2.26,.86,0x65311e,[x,.431,z])
    b.box(19.17,.713,.331,0x5e3729,[0,1.053,3.04])
    b.box(6.21,.284,.283,0xdb9859,[-3.18,1.799,3.071],tilt(.02))
    b.box(1.76,.297,.301,soot,[.62,1.875,3.071],tilt(.02))
    b.ball(.327,soot,[1.53,1.893,3.08],[1.413,.91,.81],9)
  },{pigment:pigment(w,'wood')})
  const ember=(w:World)=>.81*(1-w.cue(131.8,151.37))+.41*fire(w)
  w.piece('Last ember',boxes,(_,l)=>{
    l.ball(.193,0xff5a21,[1.74,1.973,3.24],[1.519,1,.817],8,2.11)
  },{emission:w.lens(ember)})
  const bowlScale=1.78,bowlAt=w.offset(boxes,7.65,deck,1.42,bowlScale)
  w.piece('Morning soup and a spoon',bowlAt,b=>bowl(b,0,0,0),{
    motion:(w,o)=>{o.scale.setScalar(.031+.969*morning(w))}})
  vapour(w,'Smoke of a spent match',w.offset(boxes,1.73,1.82,3.1),0xced5dd,3.81,8.27,.691,ember,false,lightRange)
  vapour(w,'Breakfast steam',w.offset(bowlAt,0,.876,0,1/bowlScale),0xfff2cd,4.89,8.19,.73,morning,false,lightRange)
  const lampX=-9.575,lampScale=1.69
  const lamp=(w:World)=>.41+1.11*sleep(w)
  w.piece('A reading lamp',boxes,(b,l)=>{
    shade(b,l,lampX,deck,-1.24,lampScale)
  },{emission:w.lens(lamp)})
  const bulb=w.offset(boxes,lampX,deck+1.84*lampScale,-.41)
  w.glow(bulb,glow,7.1,w=>1.71*lamp(w))
  halos(w,bulb,glow,9,8,.49,lamp,lightRange)
}

function nightPorch(w:World,houses:Pin[]){
  cottages(w,houses,{face:0x724240,trim:0xf0edcd,roof:0x274456,snow:true,light:0xffbd63,smoke:true,
    power:w=>.76+.91*sleep(w)})
  w.piece('The bedroom light',houses,(_,l)=>{
    l.box(1.113,2.63,.176,0xffb761,[0,1.74,3.648],undefined,1.57)
  },{emission:w.lens(w=>.37+sleep(w)),far:168})
  w.piece('A quietly closing door',w.offset(houses,-.653,.516,3.87),b=>{
    b.box(1.31,2.66,.236,0x4d3430,[.653,1.33,0])
    b.box(.91,1.11,.217,0x75473b,[.653,1.86,.061])
    b.box(.91,.93,.217,0x75473b,[.653,.639,.061])
    b.ball(.073,0xf9bb49,[1.09,1.26,.243],1,7)
  },{far:143,motion:(w,o)=>{o.rotation.y=-.029-.691*sleep(w)}})
}

export const matchboxPines:Place={
  number:120,id:'pust-vse-gorit',name:'Matchbox Pines',accent:'#ff9862',duration:186.456,
  description:'A forest grows out of a matchbox label as the smoke gives way to steam from a bowl of soup.',
  setting:{
    light:[
      [0x132036,0xe66a3c,0x7a4451,0xffa64e,.77,.187],
      [0x07172b,0x305977,0x253a52,0x8bcce4,.986,.267],
      [0x23476a,0xffb889,0x926575,0xffbb74,.451,.139],
    ],
    ground:['snow',0x8da9c1,0xedf1f7],horizon:['forest',0x173341,0x3e5365],
    sky:'crescent',air:'snow',lamps:'frost',bearing:-.37,wet:.18,overcast:.241,haze:3.993,
    changes:[.219,.359,.751,.879],
  },
  *build(w){
    const live=new T.Color(0xff5e21),smoke=new T.Color(0x923b37)
    w.play(w=>{
      const h=fire(w)
      w.site.light.horizon.lerp(live,h*.631)
      w.site.light.fog.lerp(smoke,.59*h)
      w.brush.sparks.value=.339+.69*sleep(w)+.51*morning(w)
    })
    // Both window seats and the moving portrait follow the feature lots.
    // Face the street on either bank but keep the drawer clear of the cabin.
    const boxes=w.row(p=>p.feature()&&p.at(23.6,13.53*p.sign,1.039,-.13,p.outer?.237:-.237))
    w.assembly(boxes,portraitRange)
    label(w,boxes)
    yield
    breakfast(w,boxes)
    yield
    const cabins=w.row(p=>p.at(18.74,-p.sign*12.71,1.291,-.171,p.outer?-.23:.23))
    nightPorch(w,cabins)
    yield
    conifers(w,belt(w,6,39.3,7.4,.71,1.73),tones,snow,13.19,3.31,266)
    conifers(w,w.row((p,r)=>p.at(9.34,-p.sign*r.range(19,24),r.range(.71,1.27),-.271)),tones,snow,7.83,1.84)
    mist(w,0xffcf9f,.34,w=>.11+.971*fire(w),11.17)
  },
}
