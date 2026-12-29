import {halos} from '../air'
import {apartments,fence,washingLine} from '../buildings'
import {orchard} from '../flora'
import {rod,stem,surface} from '../forms'
import {cup,shade} from '../hearth'
import {vapour} from '../mist'
import {pigment} from '../pigment'
import {bay,bookcase,radiator,table} from '../rooms'
import {tau,type Pin,type Place,type V,type World} from '../world'

const amber=0xffaa51,wall=0x957161,dark=0x553439,cream=0xffeacb,red=0xdb302c
const outage=(w:World)=>w.cue(44.17,45.53)*(1-w.cue(75.47,91.44))
const tea=(w:World)=>w.cue(50.19,54.47)*(1-w.cue(82.71,95.29))+w.cue(137.47,143.11)*(1-w.cue(191.19,209.1))
const open=(w:World)=>.319+.49*w.cue(18.81,25.13)+.193*tea(w)
const lamp=(w:World)=>.951-.861*outage(w)+.491*tea(w)

// Let the loop breathe over the warm cups while the two cord ends stay
// fixed to the frame. Even at maximum billow the curtains stop at z=3.45.
const eye=7.63,front=3.731
function wool(w:World,rooms:Pin[]){
  const twist=0xff8769
  w.piece('Two lengths of red wool',w.offset(rooms,0,eye,front),b=>{
    const knot=-1.641
    for(const s of [-1,1]){
      // Paired plies, passed under the brass stud and tucked into the knot.
      const cord=(t:number):V=>[s*6.71*(1-t),knot*t-.973*Math.sin(t*Math.PI),.057*s*t]
      stem(b,red,cord,.079,55,7)
      stem(b,twist,t=>{
        const [x,y,z]=cord(t)
        const a=t*tau*17
        return [x,y+.073*Math.cos(a),z+.073*Math.sin(a)]
      },.024,121,4)
      const loop=(t:number):V=>[s*1.117*Math.sin(t*Math.PI),
        knot+.73*Math.sin(Math.PI*t)+.457*Math.sin(t*tau),.071*s*Math.cos(t*Math.PI)]
      stem(b,red,loop,.081,31,7)
      stem(b,twist,t=>{
        const [x,y,z]=loop(t)
        return [x,y+.03,z+.069]
      },.017,31,4)
      const end=(t:number):V=>[s*(.919*t-.123*Math.sin(t*tau)),
        knot-t*(.857+.131*s)+.171*Math.sin(t*tau),.093*Math.sin(4.731*t)]
      stem(b,red,end,.071,25,6)
      for(let j=-1;j<=1;j++){
        const [x,y,z]=end(1)
        stem(b,j?red:twist,t=>[x+.077*s*t+j*.063*t,y-.171*t,z+.041*j*t],.021,3,4)
      }
    }
    b.ball(.197,red,[0,knot,0],[1,.77,1],11)
    for(const x of [-.07,0,.07])stem(b,twist,t=>[x,.153*Math.sin(t*tau)+knot,.191*Math.cos(t*tau)],.021,15,4)
  },{far:114,cast:false,pigment:pigment(w,'cloth'),motion:(w,o)=>{
    const heat=tea(w)
    o.scale.y=1.171-.221*heat+.029*heat*Math.sin(w.t*1.317)
  }})
}

function shelter(w:World,rooms:Pin[]){
  bay(w,rooms,wall,cream,0x2a5369,open)
  w.piece('Tea on the sill',rooms,(b,l)=>{
    table(b,.47,1.019,.37,7.71,2.09,3.19,dark)
    cup(b,-.769,3.191,.619,1.891,cream)
    cup(b,1.591,3.191,.19,1.691,0xb6d8ac)
    shade(b,l,-3.99,1.06,-.193,2.316,amber)
    bookcase(b,-4.23,1.01,-5.91,4.27,7.391,dark,[0xad562d,0x2e5267,0xf3bad4,0x647b52],5)
    radiator(b,4.57,1.04,1.193,1.881)
    rod(b,[6.131,2.29,1.193],[6.13,8.739,1.193],.113,dark)
    for(const x of [-6.71,6.71]){
      rod(b,[x,eye,3.331],[x,eye,front],.097,0xa86732)
      b.ball(.193,0xc1803a,[x,eye,front],[1,1,.83],11)
      b.torus(.149,.027,cream,[x,eye,front+.113])
    }
    // Hand-pieced quilt thrown over the end of a day bed.
    b.box(5.91,1.441,3.73,dark,[2.36,1.73,-3.37])
    b.ball(1.23,cream,[4.447,3.29,-3.911],[.871,.51,1.313],10)
    for(let j=0;j<6;j++)for(let i=0;i<8;i++){
      surface(b,(j+i)%3?[0x56658c,0x3e7387][i%2]:0xd7a576,4,4,(u,v)=>{
        const x=(u+i)/8,z=(j+v)/6
        return [x*6.033-.731,2.91+.23*Math.cos(17*x+z*9)+.271*Math.sin(11*z+3*x)-1.371*z**11,-5.34+z*4.331]
      })
    }
  },{emission:w.lens(lamp),far:127})
  w.glow(w.offset(rooms,-3.81,5.331,-.171),amber,11.61,w=>lamp(w)*3.31)
  halos(w,w.offset(rooms,-3.99,5.231,1.873),amber,9.31,10.31,.37,lamp)
  vapour(w,'Steam above the cups',w.offset(rooms,-.81,4.31,.613),cream,3.41,3.91,.681,tea)
  wool(w,rooms)
}

export const warmWindow:Place={
  number:11,id:'kazhdyy-kto-delal-tebe-bolno',name:'The Warm Window',accent:'#ffae69',duration:213.273,
  description:'A red thread stretches between blue curtains as the apartment blocks go dark around two cups of tea.',
  setting:{
    light:[[0x0d253e,0x877082,0x4b516b,0xffb174,.781,.156],[0x06112a,0x264e6d,0x203555,0xb6d7ff,.987,.196],
      [0x1e375d,0xeca584,0x946979,0xffc96b,.643,.129]],
    sky:'crescent',air:'snow',ground:['snow',0x536e88,0xa7c4d3],horizon:['city',0x152638,0x384870],
    lamps:'frost',wet:.46,haze:3.33,overcast:.609,bearing:.539,changes:[.081,.231,.69,.961],
  },
  *build(w){
    const rooms=w.row(p=>p.feature()&&p.at(20.47,p.sign*14.71,1.139,-.347,p.outer?.179:-.179))
    w.assembly(rooms,149)
    shelter(w,rooms)
    yield
    const blocks=w.row((p,r)=>p.at(p.outer?r.range(43.97,56.11):r.range(42.81,51.23),0,[1.43,r.range(.771,1.19),1.291],-.71))
    apartments(w,blocks,{wall:0x677785,band:0x334555,trim:0x4b4649,bays:9,floors:11,pane:0xffbc6b,
      balconies:true,snow:true,bright:.391,power:w=>.811*(1-.94*outage(w))+.37*w.cue(119,135)})
    yield
    const yards=w.row(p=>p.at(10.771,-p.sign*12.81,1,-.17))
    w.piece('Snow on the wash',yards,b=>{
      for(const x of [-6,6])rod(b,[x,-.37,0],[x,3.33,0],.081,dark)
      washingLine(b,[-6,3.16,0],[6,3.16,0],11,[cream,0x9cb5d4,0xb6766e])
    },{far:109})
    fence(w,w.row(p=>p.at(6.721,1.31)),dark,true,13.41)
    orchard(w,w.row((p,r)=>p.at(22.41,-p.sign*17.43,r.range(1.331,1.971),-.19)),dark,[dark],undefined,true)
    w.play(w=>{w.brush.sparks.value=.61+.71*outage(w)})
  },
}
