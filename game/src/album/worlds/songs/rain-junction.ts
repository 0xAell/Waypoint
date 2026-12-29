import {FIFTH,MADISON,elevation,half} from '../../../manhattan/line'
import {rod,stem,twig} from '../forms'
import {bench,stationClock} from '../keepsakes'
import {mist} from '../mist'
import {pigment} from '../pigment'
import {bogies,viaduct} from '../rail'
import {pin,plots,up,type Motion,type Pin,type Place,type World} from '../world'

const iron=0x20263a,wine=0x942834,green=0x1e5851,gold=0xf59931,tin=0x606977,sky=0x637d92
const amber=0xffaa39,cream=0xffdf9b,white=0xe8e8d7
const deck=7.319,distance=31.71,transfer=17.73
const doors=(w:World)=>1-w.cue(21.917,22.79)+w.cue(44.317,45.31)-w.cue(61.13,62.13)+
  w.cue(83.73,84.73)-w.cue(104.93,105.91)+w.cue(142.31,143.31)-w.cue(171.31,172.31)+
  w.cue(177.31,178.317)-w.cue(182.137,183.13)+w.cue(187.71,188.73)-w.cue(192.57,193.71)
const power=(w:World)=>.917+.319*doors(w)+.119*w.strength
const departures=[[23.91,44.31],[63.17,83.71],[106.31,142.13],[194.11,213.17]]

/** One platform at each major stop. A train uses the actual distance
 * to its neighbour, so all doors reach the boarding edges together. */
function local(w:World,stops:Pin[]){
  const slots:Pin[]=[],next:number[]=[]
  for(let lane=0;lane<4;lane++){
    const line=stops.filter((_,i)=>addresses[i].lane===lane)
    const sign=lane%2?1:-1
    line.sort((a,b)=>sign*(a.matrix.elements[14]-b.matrix.elements[14]))
    const first=line[0].matrix.elements
    line.unshift(pin(first[12],0,first[14]-sign*239.71,-sign*Math.PI/2))
    for(let j=0;j<line.length;j++){
      const p=line[j],e=p.matrix.elements
      const length=j===line.length-1?239.71:sign*(line[j+1].matrix.elements[14]-e[14])
      const origin=pin(e[12],0,e[14],-sign*Math.PI/2)
      for(const u of [-1,0,1]){
        const pos=origin.matrix.clone()
        pos.elements[14]+=sign*u*16.131
        slots.push({matrix:pos})
        next.push(length)
      }
    }
  }
  let progress=0
  w.play(w=>{
    progress=0
    if(w.reduced)return
    for(const [a,b] of departures)if(w.seconds>=a&&w.seconds<b)progress=w.cue(a,b)
  })
  const pose=(side:number):Motion=>(w,o,_f,i,p)=>{
    const move=next[i]*progress
    const e=p.matrix.elements,z=e[14]+e[2]*move
    const head=elevation(z+5.31*e[2]),tail=elevation(z-5.31*e[2])
    const pitch=Math.atan2(head-tail,10.62)
    const dx=side*.959*doors(w)
    o.position.set(move+dx*Math.cos(pitch),deck+(head+tail)*.5+dx*Math.sin(pitch),0)
    o.rotation.z=pitch
  }
  w.piece('Three-car local',slots,(b,l)=>{
    b.box(15.91,2.91,2.93,wine,[0,2.371,0])
    b.box(15.919,1.631,2.991,gold,[0,2.831,0])
    b.box(16.01,.317,2.973,tin,[0,3.917,0])
    b.box(14.93,.137,1.93,iron,[0,4.13,0])
    for(const s of [-1,1]){
      const x=s*7.93
      b.box(.137,1.371,2.571,iron,[x,2.731,0])
      l.box(.113,.191,1.719,cream,[x*1.009,3.071,0])
      for(const d of [-1,1]){
        l.ball(.159,white,[x,1.43,d*.939],1,7,1.913)
        b.box(1.317,1.391,.141,iron,[6.47*s,2.73,d*1.49])
      }
      const z=s*1.491
      for(let j=0;j<3;j++){
        const x0=(2.119+j*1.957)*s
        l.box(1.69,1.217,.081,cream,[x0,2.731,z],undefined,1.113)
        b.box(.091,1.29,.137,iron,[x0+.317,2.731,z+.037])
      }
    }
    for(const s of [-1,1]){
      for(let j=0;j<3;j++){
        const x=(2.119+j*1.957)*s
        l.box(1.69,1.217,.081,cream,[x,2.731,-s*1.491],undefined,1.113)
        b.box(.091,1.29,.137,iron,[x+.317,2.731,-s*1.491-.037])
      }
    }
    b.box(2.119,2.631,.119,iron,[0,2.391,1.517])
    l.box(1.837,2.431,.117,amber,[0,2.431,1.541])
    b.box(.091,2.191,.113,green,[0,2.317,1.591])
    b.box(1.971,.137,.31,white,[0,1.13,1.61])
    bogies(b,5.317)
  },{far:191,margin:311,pigment:pigment(w,'foil'),emission:w.lens(power),motion:pose(0)})
  for(const s of [-1,1])w.piece('Platform door '+s,slots,(b,l)=>{
    b.box(.971,2.591,.131,wine,[s*.49,2.417,1.731])
    b.box(.939,1.637,.137,gold,[s*.49,2.931,1.739])
    b.box(.771,1.419,.147,iron,[s*.49,2.831,1.751])
    l.box(.619,1.21,.153,sky,[s*.49,2.831,1.77])
  },{far:191,margin:311,motion:pose(s)})
}

function hall(w:World,sites:Pin[]){
  w.piece('The junction platform',sites,(b,l)=>{
    b.box(35.71,.731,7.137,iron,[0,8.019,5.71])
    l.box(35.739,.107,.11,amber,[0,8.217,9.319])
    for(const s of [-1,1]){
      const x=s*11.31
      b.box(1.19,8.13,5.13,iron,[x,3.39,5.31])
      rod(b,[x,4.73,5.391],[x+s*4.319,7.91,5.391],.39,green)
      twig(b,green,[x,8.19,8.71],[x,14.39,8.71],.231,.197)
      b.box(9.391,.417,6.31,green,[x,14.317,6.319],[.117,0,0])
      l.box(8.717,.169,.139,cream,[x,14.71,9.417])
      bench(b,x,8.391,5.311,5.917)
      b.box(.317,1.817,1.119,green,[s*3.93,9.317,6.917])
    }
    for(let j=0;j<23;j++){
      const x=-15.713+j*.731,y=.217+j*.371
      b.box(.793,.37,3.217,tin,[x,y,11.319])
      l.box(.319,.101,.319,amber,[x,y,12.831])
    }
    b.box(3.717,.331,4.119,tin,[.393,8.241,10.791])
    for(const s of [-1,1]){
      const z=11.319+s*1.519
      rod(b,[-15.73,1.313,z],[.031,9.317,z],.071,green)
      for(let j=1;j<=21;j+=4){
        const x=-15.713+j*.731,y=.217+j*.371
        b.box(.137,y+1.317,.137,green,[x,(y+.719)*.5,z])
      }
    }
    b.box(.671,15.93,.671,green,[4.31,7.13,9.171])
    b.box(1.131,1.871,1.131,green,[4.31,13.917,9.171])
    b.box(31.93,4.031,.417,iron,[0,1.717,8.531])
    for(const x of [-13.71,-4.917,5.917,14.719]){
      b.box(.417,4.17,.391,green,[x,5.731,8.531])
      for(const s of [-1,1]){
        rod(b,[x,4.71,8.531],[x+s*2.13,7.717,8.531],.131,green)
      }
    }
    stem(l,sky,t=>[-14.91+t*29.91,2.319+.671*Math.cos(8.71*t),8.791],.043,39)
    for(let j=0;j<18;j++){
      const t=j/17,x=-15.31+t*30.619,y=1.931+1.017*Math.sin(11.73*t)
      l.cyl(j%7?.17:.31,.17,.147,cream,[x,y,8.917],up,9)
    }
    stem(l,amber,t=>[-15.31+t*30.619,1.931+1.017*Math.sin(11.73*t),8.819],.093,43)
  },{far:193,pigment:pigment(w,'foil'),emission:w.lens(power)})
  stationClock(w,w.offset(sites,4.31,16.173,9.173,3.419),cream,green,power)
}

function crossing(w:World){
  const spans:Pin[]=[],posts:Pin[]=[],cars:Pin[]=[]
  for(const p of addresses)if(p.lane===1){
    const z=p.z-15.731
    for(let j=-10;j<=17;j++)spans.push(pin(j*26,elevation(z)+transfer,z,0))
    for(const x of [-238,-181,-121,-69,-14,19.93,62.71,96.71,135.93,173.71,219.71,256.91,312.31,372.39,425])
      posts.push(pin(x,elevation(z),z,0))
    for(let j=0;j<4;j++)cars.push(pin(96.13,elevation(z)+transfer,z,0))
  }
  w.piece('East to west',spans,(b,l)=>{
    b.box(26.031,.691,4.319,iron,[0,-.617,0])
    for(const s of [-1,1]){
      b.box(26.031,.231,.219,tin,[0,-.073,s*.803])
      l.box(26.017,.11,.173,amber,[0,-.491,s*2.191])
      for(let j=0;j<11;j++){
        const x=(j-5)*2.363
        b.box(.137,1.517,.173,green,[x,.119,2.073*s])
      }
      b.box(26.031,.131,.137,green,[0,.817,2.073*s])
    }
  },{far:263})
  w.piece('Interchange piers',posts,b=>{
    twig(b,green,[0,-.731,0],[0,transfer-1.13,0],.973,.719,9)
    for(const s of [-1,1])rod(b,[0,transfer-5.13,0],[s*6.117,transfer-.913,0],.417,green)
  },{far:233})
  w.piece('The crossing train',cars,(b,l)=>{
    b.box(15.817,2.713,2.919,green,[0,2.37,0])
    b.box(15.891,.291,2.971,tin,[0,3.773,0])
    for(const s of [-1,1])for(let j=0;j<8;j++)
      l.box(1.493,1.217,.093,j%3?cream:amber,[(j-3.5)*1.891,2.717,s*1.461])
    bogies(b)
  },{far:209,margin:493,emission:w.lens(power),motion:(w,o,_f,i)=>{
    const t=(w.t+15.73)%47.113
    o.position.x=443.11-18.81*t-16.19*(i%4)
  }})
}

const addresses=plots.filter(p=>p.feature())
export const rainJunction:Place={
  number:92,id:'joker-james-ostkroyts',name:'Rain Junction',accent:'#fba33a',duration:209.74,
  description:'A three-car local waits under the junction clock while a second train crosses above it in the rain.',
  setting:{
    light:[[0x182540,0x6a6473,0x474658,0xffbe69,.847,.157],[0x182743,0x535874,0x353d59,0xd69871,.911,.171],
      [0x3c4661,0xe89354,0x825b59,0xf5b563,.571,.117]],ground:['paving',0x282832,0x42546a],horizon:['city',0x262439,0x67657b],
    sky:'storm',air:'rain',lamps:'platform',wet:.947,haze:4.173,bearing:1.093,overcast:.713,changes:[.207,.381,.671,.919],
  },
  *build(w){
    const base=addresses.map(p=>p.at(distance,p.sign*11.13,1,-.17))
    const tracks=[FIFTH,MADISON].flatMap(x=>[-1,1].map(s=>({x:x+s*(half(x)+distance),reverse:s<0,deck,phase:0})))
    viaduct(w,tracks,green,iron,false)
    yield
    hall(w,base)
    local(w,base)
    yield
    crossing(w)
    w.piece('Signal boxes',w.row(p=>!p.feature()&&p.at(21.931,p.sign*5.17,1,-.19)),(b,l)=>{
      b.box(9.319,4.71,5.317,green,[0,1.917,0])
      b.box(9.917,.419,5.91,tin,[0,4.31,0])
      for(let j=0;j<5;j++){
        b.box(1.517,1.713,.217,iron,[(j-2)*1.73,2.713,2.67])
        l.box(1.39,1.581,.113,j===3?cream:sky,[(j-2)*1.73,2.713,2.761])
        b.box(.091,1.937,.113,tin,[(j-2)*1.73,2.713,2.861])
      }
    },{far:163,emission:w.lens(power)})
    mist(w,0x838fa1,.293)
  },
}
