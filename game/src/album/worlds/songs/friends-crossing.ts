import {halos} from '../air'
import {apartments} from '../buildings'
import {hoop,rod,wire} from '../forms'
import {bezel} from '../../../world/courierCase'
import {mist} from '../mist'
import {pigment} from '../pigment'
import {tau,tilt,up,type Pin,type Place,type World} from '../world'

const steel=0x746477,ink=0x181927,rust=0x914031,slate=0x394459,sunset=0xce5532,harbour=0x67acb1
const cream=0xffdeac,red=0xff3638,ice=0x81faff
const recall=(w:World)=>w.cue(7.89,13.19)*(1-w.cue(37.29,54.11))+w.cue(67.88,74.291)*(1-w.cue(107.51,137.371))
const friend=(w:World)=>w.cue(18.191,28.63)*(1-w.cue(33.791,42.391))+w.cue(77.411,89.791)
const light=(w:World)=>.211+1.09*recall(w)+.31*friend(w)

// The west and east lamps lean in across the river to answer each other.
// Keep the lifting bails inside their halos even at the closest approach.
function lantern(w:World,site:Pin[],s:number){
  const east=s>0,ground=east?harbour:sunset,signal=east?ice:red
  w.piece(east?'East lantern':'West lantern',site,(b,l)=>{
    const r=east?3.319:3.633
    bezel(b,ink,2*r,6.53,1.391,-.921,1.921,0,0,.107)
    bezel(b,ground,2*r-.371,6.161,1.193,1.093,.227,0,0,.057)
    b.cyl(2.441,2.67,.561,ink,[0,0,1.463],up,23)
    hoop(b,cream,0,0,1.779,2.287,2.287,.091)
    l.ball(1.971,signal,[0,0,1.809],[1,1,.43],17,1.637)
    for(let j=-2;j<=2;j++){
      const y=j*.681
      b.box(4.391,.093,.193,ink,[0,y,2.871-.127*j*j])
      for(const d of [-1,1]){
        const z=d*(r-.537)
        b.box(.153,.41,.139,cream,[z,y,1.357])
        b.cyl(.093,.093,.169,steel,[z,y,1.454],up,7)
      }
    }
    for(const d of [-1,1]){
      for(let j=0;j<3;j++)b.box(4.67-j*1.041,.37,2.731,j===1?cream:ground,[0,d*(3.19+.32*j),.083])
      b.cyl(.329,.317,1.31,steel,[r*d,0,0],[0,0,Math.PI/2],11)
    }
    // A lifting bail and the signalman's etched location stripe.
    hoop(b,ink,0,3.483,0,1.273,1.247,.223,0,Math.PI,1,13)
    l.box(2.681,.139,.131,signal,[0,-2.79,1.381],undefined,1.711)
    b.box(1.187,.26,1.77,ink,[-s*r,.163,.033])
    b.box(1.273,.117,1.397,ground,[-s*(r+.497),.146,.173])
    l.box(.373,.127,1.29,signal,[-s*(r+.971),.193,.173])
  },{far:191,margin:16,pigment:pigment(w,'cloth'),emission:w.lens(light),motion:(w,o,f)=>{
    const nearness=friend(w)
    o.position.set(s*(7.461-2.731*nearness),1.77*recall(w)+.441*Math.sin(w.t*.419+f),0)
    o.rotation.set(-.077+.134*Math.sin(.431*w.t+f),-s*(.173+.791*nearness),s*(.147-.083*recall(w)))
  }})
}

function crossing(w:World,p:Pin[]){
  w.piece('Suspended crossing',p,(b,l)=>{
    for(const d of [-1,1]){
      const x=13.911*d
      b.box(3.731,4.71,6.71,slate,[x,1.691,0])
      for(const s of [-1,1]){
        b.box(.47,22.97,.57,ink,[x,11.139,2.311*s])
        l.ball(.247,d<0?red:ice,[x,22.71,2.311*s],1,7,2.71)
        wire(b,[x,22.17,2.311*s],[0,19.391,2.311*s],.079,ink,.819)
        wire(b,[x,19.11,2.311*s],[0,5.711,2.311*s],.139,ink,3.791)
      }
      b.box(1.131,.41,6.14,slate,[x,21.671,0])
      for(let i=0;i<19;i++){
        const f=(i+.5)/19,h=3.17+.79*f*f
        b.box(.697,.271,4.81,i%3?slate:ink,[f*x,h,0],tilt(d*f*.117))
        if(i%3===0)for(const z of [-2.17,2.17])rod(b,[f*x,h,z],[f*x,5.71+13.37*f-15.17*f*(1-f),z],.061,steel)
      }
      for(const z of [-2.41,2.41]){
        wire(b,[0,4.617,z],[x,5.39,z],.073,steel,.219)
        wire(l,[0,2.937,z],[x,3.73,z],.053,d<0?red:ice,.191)
      }
      hoop(l,d<0?red:ice,x,3.09,3.433,.639,.639,.131,0,tau,1.479,17)
    }
  },{far:193,emission:w.lens(light)})
}

export const friends:Place={
  number:31,id:'drug',name:'Friends’ Crossing',accent:'#fb7963',duration:150.071,
  description:'Two signal lanterns lean toward each other over a suspended footbridge in a red and blue city.',
  setting:{
    light:[[0x122746,0xfd715b,0x85465a,0xff6337,.627,.151],[0x11142b,0x5a3481,0x343967,0x57d3ff,.911,.317],
      [0x2a1236,0xff451c,0x952e49,0xff7941,.61,.29]],ground:['river',0x18202c,0x413141],
    horizon:['city',0x1c2b40,0x383059],air:'motes',sky:'eclipse',lamps:'arc',wet:.871,haze:3.97,bearing:-.731,
  },
  *build(w){
    const stage=w.row(p=>p.feature()&&p.at(24.17,p.sign*10.63,1,-.19,p.outer?.189:-.189))
    w.assembly(stage,191)
    crossing(w,stage)
    const pair=w.offset(stage,0,10.691,0)
    for(const s of [-1,1])lantern(w,pair,s)
    halos(w,w.offset(pair,-5.79,.17,-2.31),red,16.131,16.131,.41,light)
    halos(w,w.offset(pair,5.79,.17,-2.31),ice,14.317,14.317,.37,light)
    yield
    apartments(w,w.row((p,r)=>p.at(p.feature()?53:29,r.range(-7.71,7.39),[1.47,r.range(.79,1.61),1],-.71)),{
      wall:0x573a46,band:slate,trim:rust,pane:red,power:light,floors:9,bays:6,fireEscape:true})
    const piers=w.row((p,r)=>p.at(13.17,-p.sign*16.31,r.range(.77,1.14),-.711))
    w.piece('Red and blue moorings',piers,(b,l)=>{
      for(const d of [-1,1]){
        b.cyl(.119,.217,3.71,steel,[d*5.93,1.591,0],undefined,7)
        l.cyl(.247,.247,.417,d>0?red:ice,[d*5.93,3.37,0],undefined,8,1.671)
      }
      for(let j=0;j<3;j++)wire(b,[-5.93,2.91-j*.61,0],[5.93,2.91-j*.61,0],.069,ink,.97-j*.13)
    },{far:137,emission:w.lens(light)})
    mist(w,0x79435b,.31,light)
  }
}
