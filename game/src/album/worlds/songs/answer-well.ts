import {halos} from '../air'
import {cottages} from '../buildings'
import {banks,belt,willow} from '../flora'
import {boulder,hoop,ring,rod,stem,surface,triangle,twig} from '../forms'
import {clusters} from '../garden'
import {mist} from '../mist'
import {pigment} from '../pigment'
import {beam} from '../shore'
import {across,tau,type Pin,type Place,type World} from '../world'

const stone=0x526679,iron=0x151c36,oak=0x644052,pearl=0xd5f7ff,moon=0x89d6ff,bronze=0xc9854a,star=0xffc66a
const glint=(w:World)=>w.cue(7.53,12.79)*(1-w.cue(49.39,61.79))+w.cue(117.89,125.37)*(1-w.cue(147.17,165.71))
const light=(w:World)=>.43+.79*glint(w)+.693*w.strength
const depth=(w:World)=>w.cue(51.91,68.17)*(1-w.cue(94.79,114.39))
const surfaceY=5.173,leap=2.217,first=38.39,last=138.69,impact=121.317,g=9.81
function watch(w:World,pins:Pin[]){
  w.piece('Moon well',pins,(b,l)=>{
    for(let j=0;j<8;j++)for(let k=0;k<27;k++){
      const a=(k+(j%2)*.5)*tau/27,r=j===7?6.339:6.231
      b.box(j===7?1.691:1.579,.79,j===7?1.73:1.31,(k+j)%3?stone:0x475a71,
        [r*Math.sin(a),j*.759-.43,r*Math.cos(a)],[0,a,0])
    }
    l.cyl(5.533,5.533,.231,moon,[0,surfaceY-.131,0],undefined,37,.79)
    for(const s of [-1,1]){
      b.cyl(.471,.631,11.91,oak,[s*6.491,10.51,-1.21],undefined,11)
      for(const h of [6.191,9.193,13.73,15.831])b.cyl(.671,.671,.419,bronze,[s*6.491,h,-1.21],undefined,11)
      b.box(10.79,.57,8.91,iron,[s*4.191,17.619,-1.719],[0,0,-s*.617])
      twig(b,oak,[s*6.471,12.39,-1.211],[s*2.41,18.71,-1.21],.317,.219,7)
      rod(b,[s*8.71,14.87,2.69],[0,20.917,2.69],.231,bronze)
      for(let j=0;j<7;j++)rod(b,[s*8.71,14.91,j*1.31-5.379],[0,20.917,j*1.31-5.379],.117,bronze)
      for(let j=0;j<9;j++){
        const a=(j+.31)*.271,x=s*6.291*Math.sin(a),z=6.291*Math.cos(a)
        b.cyl(.173,.173,.791,pearl,[x,5.623,z],undefined,8)
        l.ball(.143,star,[x,6.131,z],[.73,1.719,.73],6,2.31)
      }
    }
    b.cyl(.337,.337,16.391,oak,[0,14.131,-1.31],across,11)
    for(let j=0;j<13;j++)b.cyl(.871,.871,.331,bronze,[-4.93+.23*j,14.131,-1.31],across,13)
    hoop(l,moon,0,17.613,2.391,1.441,1.441,.107)
    for(let j=0;j<7;j++){
      const a=j*tau/7
      l.ball(.147,star,[1.441*Math.cos(a),17.613+1.441*Math.sin(a),2.421],1,7)
    }
  },{far:177,pigment:pigment(w,'stone'),emission:w.lens(light)})
  const crank=w.offset(pins,8.19,14.131,-1.31)
  w.piece('Pump handle',crank,b=>{
    rod(b,[0,0,0],[0,1.39,0],.151,iron)
    rod(b,[0,1.391,0],[1.37,1.391,0],.191,oak)
  },{far:143,motion:(w,o)=>{o.rotation.x=-5.97*depth(w)}})
  w.piece('Well line',w.offset(pins,-4.183,14.131,-.439),b=>rod(b,[0,0,0],[0,-1,0],.061,bronze),
    {far:131,motion:(w,o)=>{o.scale.y=2.79+5.19*depth(w)}})
  w.piece('Copper bucket',w.offset(pins,-4.183,11.34,-.439),(b,l)=>{
    b.cyl(1.13,.837,1.93,bronze,[0,-1.971,0],undefined,13)
    for(const y of [-1.079,-2.471])ring(b,iron,0,y,0,y>-2?1.151:.941,y>-2?1.151:.941,.109)
    hoop(b,iron,0,-1.193,0,1.19,1.19,.081,0,Math.PI)
    l.cyl(1.037,1.007,.131,moon,[0,-1.09,0],undefined,17)
  },{far:147,margin:7,pigment:pigment(w,'foil'),emission:w.lens(light),motion:(w,o)=>{
    o.position.y=-5.19*depth(w)
    o.rotation.z=.063*Math.sin(.719*w.t)
  }})
}

function answer(w:World,pins:Pin[]){
  const pool=w.offset(pins,0,surfaceY,1.137)
  w.piece('Silver answer',pool,(b,l)=>{
    surface(b,pearl,17,21,(u,t)=>{
      const s=Math.sin(t*Math.PI)**.61
      return [-2.197+4.71*t,1.071*s*Math.sin(tau*u),.737*s*Math.cos(tau*u)]
    })
    triangle(b,stone,[-1.737,0,0],[-.831,1.93,0],[1.317,.31,0])
    for(const s of [-1,1]){
      triangle(b,moon,[-1.931,.17,0],[-3.691,1.391*s,0],[-3.191,0,.071])
      triangle(b,stone,[.971,0,.63*s],[-.471,-.671,s*1.31],[.371,-.31,.631*s])
      b.ball(.173,iron,[1.691,.317,s*.491],1,8)
      l.ball(.079,star,[1.731,.397,s*.589],1,6,1.97)
      stem(l,moon,t=>[-2.13+4.31*t,.171*Math.sin(t*5.79),s*.737*Math.sin(t*Math.PI)**.53],.061,17,5)
      for(let j=0;j<17;j++){
        const p=j/17
        b.ball(.137,0x81aacf,[3.31*p-1.371,.133*Math.sin(j*3.41),s*.741*Math.sin(.591+2.11*p)],1,6)
      }
    }
  },{far:149,margin:9,pigment:pigment(w,'foil'),emission:w.lens(light),cast:false,motion:(w,o)=>{
    const t=w.seconds-(w.seconds<90?first:last)
    if(t<-.31||t>leap+.31){o.scale.setScalar(0);return}
    const a=6.71/leap
    o.position.set(-3.357+a*t,.5*g*t*(leap-t),0)
    o.rotation.z=Math.atan2(g*(leap*.5-t),a)
    o.scale.setScalar(.613+.17*glint(w))
  }})
  const speed=6.137,apex=2*speed/g
  w.piece('Thrown stone',pool,(b,l)=>{
    boulder(b,iron,[0,0,0],[.719,.731,.59],6571,9)
    ring(l,moon,0,0,0,.681,.63,.061)
  },{far:141,margin:8,motion:(w,o)=>{
    const t=w.seconds-impact+apex
    if(t<0||t>apex+.19){o.scale.setScalar(0);return}
    o.position.set(6.431*(1-t/apex),speed*t-.5*g*t*t,0)
    o.rotation.set(1.731*t,1.371*t,-3.19*t)
  }})
  const drops=pool.flatMap(p=>Array.from({length:39},()=>p))
  w.piece('Moonlit spray',drops,(_,l)=>l.ball(.131,pearl,[0,0,0],[.73,1.311,.73],6,1.719),
    {far:149,margin:9,cast:false,emission:w.lens(light),motion:(w,o,f,i)=>{
      const t=w.seconds
      const at=t<90?first:t<130?impact:last
      const exit=t>at+leap-.093&&at!==impact
      const u=t-at-(exit?leap:0)
      const key=i%39,a=key*2.39996+f
      const vy=5.171+3.39*Math.sin(key*3.731)
      if(u<0||u>2*vy/g||w.reduced){o.scale.setScalar(0);return}
      const r=u*(.71+Math.cos(key*1.173)*.31)
      o.position.set(r*Math.cos(a)+(at===impact?0:exit?3.357:-3.357),u*(vy-.5*g*u),r*Math.sin(a))
      o.rotation.z=.21*Math.sin(a)
    }})
  halos(w,w.offset(pool,0,1.331,0),moon,17.173,15.39,.39,glint)
  w.glow(w.offset(pool,0,3.137,3.317),moon,17.39,w=>3.719*light(w))
  beam(w,pool,moon,41.311,5.31,(_w,o)=>{o.rotation.set(-1.21,0,-.317,'ZXY')},w=>.047+.179*light(w))
}

export const answerWell:Place={
  number:65,id:'po-lunnomu-luchu',name:'The Answering Well',accent:'#b4e5ff',duration:169.018,
  description:'A silver fish clears the moonlit well twice, the second time in answer to a falling stone.',
  setting:{
    light:[[0x122145,0x586ba7,0x405785,0xbdedff,.91,.391],[0x101932,0x444767,0x333c59,0xa9b9e7,.931,.327],
      [0x183171,0x7ea9bc,0x587790,0xcceeff,.69,.213]],ground:['garden',0x1e3643,0x2d5657],horizon:['folds',0x17214c,0x324d71],
    sky:'moon',air:'stars',lamps:'lantern',haze:3.39,bearing:.831,wet:.739,overcast:.11,changes:[.29,.413,.661,.823],
  },
  *build(w){
    const sites=w.row(p=>p.feature()&&p.at(25.39,p.sign*13.131,1,-.191,p.outer?.191:-.191))
    w.assembly(sites,149)
    watch(w,sites)
    answer(w,sites)
    yield
    cottages(w,w.row((p,r)=>!p.feature()&&p.at(25.39,p.sign*8.97,r.range(.79,1.461),-.29)),{face:stone,roof:iron,shutters:true,light:star})
    willow(w,belt(w,1,48.37,7.41),oak,[0x133143,0x234751,0x427680])
    clusters(w,banks(w,3),[pearl,moon,0x526eb3])
    mist(w,0x8cb1c9,.217)
  },
}
