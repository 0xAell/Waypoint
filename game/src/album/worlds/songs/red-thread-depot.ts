import {Color} from 'three'
import {smooth} from '../../../core/math'
import {halos} from '../air'
import {apartments} from '../buildings'
import {banks,belt,orchard} from '../flora'
import {hoop,leaf,loft,ring,rod,stem,surface,twig} from '../forms'
import {rose} from '../garden'
import {interludes} from '../interludes'
import {mist} from '../mist'
import {pigment} from '../pigment'
import {across,tau,up,type Pin,type Place,type V,type World} from '../world'

const silver=0xbed7ec,crimson=0xdc2541,tram=0x9a233f,cream=0xf5d8b3,snow=0xf4fcff,iron=0x1b2637
const brass=0xc98537,green=0x315755,honey=0xffb74b,shadow=0x552835
const pull=(w:World)=>w.cue(21.13,29.01)-w.cue(48.417,56.517)+w.cue(80.11,88.13)-w.cue(107.513,125.917)
const bloom=(w:World)=>w.cue(33.41,35.79)-w.cue(47.937,50.71)+w.cue(92.51,94.79)-w.cue(106.917,111.231)
const heat=(w:World)=>.49+.713*pull(w)+.17*w.strength
const frost=(w:World)=>.47+w.cue(35.717,39.17)-.83*w.cue(55.73,63.31)+w.cue(94.71,96.731)
const right=17.71,deck=8.317,wire=19.137,sag=2.071,radius=.819,arm=1.731
const top=deck+6.173
const reach=Math.hypot(right,sag)
const position=(w:World)=>-8.371*Math.cos(w.t*.317)+1.17*Math.sin(2.731*pull(w))
const contact=(x:number)=>wire-sag*Math.sqrt(1-(x/reach)**2)
const crook=(h:number)=>Math.sqrt(arm*arm-(h*.5)**2)

function cars(w:World,pins:Pin[]){
  const metal=pigment(w,'foil')
  w.piece('Scarlet car',pins,(b,l)=>{
    b.box(12.317,.391,3.191,iron,[0,1.371,0])
    b.box(12.971,1.917,3.619,tram,[0,2.439,0])
    b.box(13.031,.217,3.711,cream,[0,2.479,0])
    b.box(13.113,.237,3.743,shadow,[0,3.391,0])
    b.box(13.113,.417,3.741,tram,[0,5.513,0])
    b.box(12.831,.217,3.631,snow,[0,5.831,0])
    b.box(5.131,.317,1.871,iron,[0,6.017,0])
    for(let j=0;j<=8;j++){
      const x=(j-4)*1.571
      b.box(.131,1.931,3.631,cream,[x,4.313,0])
      if(j<8)l.box(1.431,1.817,3.379,j===1||j===5?honey:cream,[x+.785,4.347,0])
    }
    for(const s of [-1,1]){
      const x=6.391*s
      b.box(.171,1.917,.217,cream,[x,4.317,0])
      b.box(.319,.431,3.531,shadow,[x,1.617,0])
      for(const d of [-1,1]){
        l.box(.113,1.817,1.57,honey,[x,4.317,.93*d])
        l.cyl(.291,.317,.371,honey,[x,2.719,d*1.137],across,9,1.417)
        for(const q of [-1,1])b.box(.113,3.831,.191,brass,[s*(4.71+.731*q),3.471,d*1.831])
        b.box(.113,2.019,.171,cream,[s*4.71,2.591,d*1.807])
        b.box(1.317,.277,.293,iron,[s*4.71,1.393,d*1.851])
        b.box(.171,.371,.139,brass,[s*4.317,2.317,d*1.939])
      }
    }
  },{far:179,pigment:metal,emission:w.lens(heat),motion:(w,o)=>{o.position.set(position(w),deck,0)}})
  w.piece('Rolling stock',pins.flatMap(p=>[p,p]),b=>{
    b.cyl(.137,.137,3.731,iron,[0,0,0],up,9)
    for(const s of [-1,1]){
      b.cyl(radius,radius,.413,iron,[0,0,s*1.417],up,25)
      hoop(b,silver,0,0,s*1.631,radius-.117,radius-.117,.107,0,tau,1,27)
      for(let j=0;j<8;j++){
        const a=tau*j/8
        rod(b,[0,0,s*1.657],[.691*Math.sin(a),.691*Math.cos(a),s*1.657],.079,iron,5)
      }
      b.cyl(.271,.271,.417,brass,[0,0,s*1.739],up,13)
    }
  },{far:179,pigment:metal,motion:(w,o,_f,i)=>{
    const x=position(w)
    o.position.set(x+(i%2?1:-1)*3.917,deck+radius,0)
    o.rotation.z=-x/radius
  }})
  // The two fixed points are the foci of an ellipse. The sum of
  // both spans stays constant as the contact shoe moves underneath.
  w.piece('Two wire spans',pins.flatMap(p=>[p,p]),(b,l)=>{
    b.cyl(.071,.071,1,brass,[0,.5,0],undefined,7)
    l.cyl(.031,.031,1,honey,[0,.5,.071],undefined,7)
  },{far:179,emission:w.lens(heat),motion:(w,o,_f,i)=>{
    const x=position(w),y=contact(x),dx=(i%2?right:-right)-x,dy=wire-y
    o.position.set(x,y,0)
    o.rotation.z=Math.atan2(-dx,dy)
    o.scale.y=Math.hypot(dx,dy)
  }})
  w.piece('Scissor pantograph',pins.flatMap(p=>Array(4).fill(p)),b=>{
    b.cyl(.109,.109,arm,iron,[0,.5*arm,0],undefined,7)
    b.ball(.177,brass,[0,.019,0],1,9)
    b.ball(.177,brass,[0,arm,0],1,9)
  },{far:179,pigment:metal,motion:(w,o,_f,i)=>{
    const x=position(w),h=contact(x)-top,u=i%4>1
    o.position.set(x,u?contact(x):top,0)
    o.rotation.z=Math.atan2((i%2?1:-1)*crook(h),(u?-.5:.5)*h)
  }})
  w.piece('Copper shoe',pins,b=>{
    b.box(.731,.157,2.113,brass,[0,0,0])
  },{far:179,pigment:metal,motion:(w,o)=>{const x=position(w);o.position.set(x,contact(x),0)}})
}

function bobbins(w:World,pins:Pin[]){
  w.piece('Tall spool sockets',pins,(b,l)=>{
    for(const s of [-1,1]){
      const x=s*right
      loft(b,tram,[[-1,1.931],[.7,1.91],[1.19,1.317],[6.717,1.319],[7.591,1.831],[8.311,1.917]]
        .map(([y,r])=>[y,r,r,x,0]),17)
      for(const h of [.731,6.917,7.713,8.57])b.cyl(1.91,1.91,.317,brass,[x,h,0],undefined,21)
      b.cyl(.319,.419,11.317,iron,[x,13.517,0],undefined,11)
      l.ball(.479,honey,[x,wire,0],1,11)
      for(let j=0;j<29;j++){
        const h=1.419+j*.183
        ring(b,j%11?crimson:cream,x,h,0,1.379,1.379,.079,1,17)
      }
      b.box(2*right,.31,.237,silver,[0,deck-.157,s*1.417])
      b.box(2*right,.139,.317,iron,[0,deck-.317,s*1.417])
    }
    for(let j=0;j<27;j++)b.box(.137,.173,3.313,iron,[(j-13)*1.237,deck-.47,0])
  },{far:191,pigment:pigment(w,'foil'),emission:w.lens(heat)})
  w.piece('Paired scarlet threads',pins.flatMap(p=>[p,p]),(_,l)=>{
    l.box(2*right,.271,.151,crimson,[right,0,0])
  },{far:179,emission:w.lens(w=>.931+heat(w)),motion:(w,o,_f,i)=>{
    const s=i%2?1:-1
    o.position.set(-right,deck-.157,s*1.597)
    o.scale.x=pull(w)
  }})
  w.piece('Turning bobbins',pins.flatMap(p=>[p,p]),b=>{
    b.cyl(1.71,1.71,.213,shadow,[0,0,0],undefined,21)
    for(let j=0;j<13;j++){
      const a=tau*j/13
      b.ball(.191,cream,[1.317*Math.sin(a),.137,1.317*Math.cos(a)],1,7)
    }
  },{far:179,motion:(w,o,_f,i)=>{
    const s=i%2?1:-1
    o.position.set(s*right,deck+.531,0)
    o.rotation.y=s*pull(w)*2*right/1.379
  }})
}

const vine=(u:number):V=>[(2*u-1)*right,7.319-4.831*Math.sin(Math.PI*u),1.417]
function hangingGarden(w:World,pins:Pin[]){
  w.piece('Catenary of leaves',pins,b=>{
    stem(b,green,vine,.137,37)
    for(let j=0;j<17;j++){
      const p=vine((j+1)/18)
      leaf(b,green,p,[p[0]+.917,p[1]+(j%2?1:-1)*1.537,p[2]+.71],.731,.317,.17)
    }
  },{far:181})
  const red=pigment(w,'cloth')
  red.emissive.set(0x500813)
  w.piece('Seven red roses',pins.flatMap(p=>Array(7).fill(p)),(b,l)=>{
    rose(b,[0,0,0],1.91,crimson)
    l.ball(.471,honey,[0,1.71,0],1,9)
  },{far:179,pigment:red,emission:w.lens(heat),motion:(w,o,_f,i)=>{
    const k=i%7
    o.position.set(...vine((1+k)/8))
    o.rotation.x=1.317+.13*Math.sin(w.t*1.71+k)
    o.rotation.y=k*2.317
    o.scale.setScalar(bloom(w))
  }})
  w.piece('Snow roses',banks(w,3),b=>{
    for(let j=0;j<5;j++)rose(b,[(j-2)*.719,.137,.47*Math.sin(j)],.437,j%3?crimson:snow,j)
  },{far:93,pigment:red,motion:(w,o,f)=>{
    o.scale.setScalar(bloom(w))
    o.rotation.z=.071*Math.cos(f+1.317*w.t)
  }})
  halos(w,w.offset(pins,0,11.419,3.173),honey,34.71,13.717,.371,heat)
  w.glow(w.offset(pins,0,4.131,6.731),crimson,23.131,w=>2.117*bloom(w))
}

/** The track and the cloth use the same pull. Each seventh runs the
 * shuttle across the warp, then parks it beyond the last strand while
 * the two sets of yarn cross. Running the pull backwards unpicks it. */
function winterLoom(w:World){
  const pins=interludes(w,p=>[15.631+.87*Math.cos(p.phase),p.sign*(-2.131+1.717*Math.sin(p.phase)),.113*Math.cos(p.phase)])
  const width=3.615,selvedge=width*.5,pitch=.287,base=.817,beam=4.193,lift=.487
  const wood=pigment(w,'wood')
  wood.emissive.setHex(0x301b21)
  w.piece('Winter loom',pins,b=>{
    for(const side of [-1,1]){
      const x=2.921*side
      b.box(.393,4.419,.389,shadow,[x,2.119,0])
      b.box(.531,.317,2.131,iron,[x,.137,0])
      for(const s of [-1,1]){
        rod(b,[x,.247,s*.913],[x,1.531,s*.139],.083,brass,5)
        b.box(.431,.137,.191,brass,[x,1.541,s*.131])
      }
      b.box(.433,2.117,.069,tram,[x,2.891,.21])
      for(const y of [.651,4.321])b.cyl(.237,.237,.547,brass,[x,y,0],up,9)
    }
    b.cyl(.191,.191,6.119,tram,[0,.637,0],across,13)
    b.cyl(.163,.163,5.931,iron,[0,4.337,0],across,13)
    b.box(6.467,.231,.571,shadow,[0,4.571,0])
    b.box(6.557,.191,.653,snow,[0,4.741,0])
    for(let j=0;j<15;j++){
      const x=(j-7)*width/15
      const h=.219+.079*Math.cos(x*4.71)
      b.cyl(.071,.031,.371,j%3?cream:crimson,[x,h+.181,.021],undefined,5)
      b.cyl(.089,.089,.091,brass,[x,h+.291,.021],undefined,5)
    }
  },{cast:false,pigment:wood})

  let row=0,x=0,y=0,gap=0
  w.play(w=>{
    const count=w.reduced?7:7*pull(w)
    row=Math.min(6,Math.floor(count))
    const phase=count-row,side=row%2?-1:1,swap=smooth(.79,1,phase)
    x=2.261*side*(2*smooth(0,.79,phase)-1)
    y=base+pitch*(row+swap)
    gap=.337*side*(1-2*swap)
  })
  const yarn=w.lens(w=>.419+.173*pull(w))
  // Both selvedges travel with their half of the warp. A fixed edge
  // cord would cut straight through the passing shuttle.
  const spacing=width/17
  w.piece('Wool warp',pins.flatMap(p=>[p,p,p,p]),(_b,l)=>{
    for(let j=0;j<9;j++){
      const x=-selvedge+spacing*2*j
      twig(l,cream,[x,0,0],[x,1,0],.027,.027,4)
    }
  },{cast:false,emission:yarn,motion:(_w,o,_f,i)=>{
    const upper=i%2,odd=i%4>=2,z=odd?-gap:gap
    const dy=upper?beam-y-lift:lift,dz=upper?-z:z
    o.position.set(odd?spacing:0,upper?y+lift:y,upper?z:0)
    o.rotation.x=Math.atan2(dz,dy)
    o.scale.y=Math.hypot(dy,dz)
  }})

  // One length per uninterrupted colour. Only the end under the
  // shuttle changes, so completed stitches never stretch across a row.
  const design=['...............','...o.......o...','..o.o.....o.o..','.o.*.o...o.*.o.',
    '..o.o.....o.o..','...o.......o...','...............']
  const lengths:{j:number,left:number,right:number,dye:string}[]=[]
  for(const [j,line] of design.entries()){
    const edge=(i:number)=>width*(i/line.length-.5)
    for(let a=0,b=1;a<line.length;a=b,b++){
      while(b<line.length&&line[b]===line[a])b++
      lengths.push({j,left:edge(a),right:edge(b),dye:line[a]})
    }
  }
  const pale=new Color(cream),red=new Color(crimson),glint=new Color(honey)
  const fabric=pins.flatMap((p,i)=>{
    const [ground,stitch]=i%3===2?[pale,red]:[red,pale]
    return lengths.map(({dye})=>({...p,tint:dye==='*'?glint:dye==='o'?stitch:ground}))
  })
  w.piece('Winter diamonds',fabric,(_b,l)=>{
    surface(l,0xffffff,1,1,(u,v)=>[u,.041+.187*v,.097])
    surface(l,0xffffff,1,1,(u,v)=>[u,.228+.053*v,.097-.091*v],1.31)
    surface(l,0xffffff,1,1,(u,v)=>[u,.041-.039*v,.097-.083*v],.43)
    surface(l,0xffffff,1,1,(u,v)=>[u,.002+.279*v,-.053],.53)
  },{cast:false,emission:w.lens(w=>.617+.23*pull(w)),motion:(_w,o,_f,i)=>{
    const part=lengths[i%lengths.length]
    if(part.j>row){o.scale.x=0;return}
    let {left,right}=part
    if(part.j===row){
      if(row%2)left=Math.max(left,x)
      else right=Math.min(right,x)
    }
    o.position.set(left,base+pitch*part.j,0)
    o.scale.x=Math.max(0,right-left)
  }})
  w.piece('Flying shuttle',pins,(_b,l)=>{
    l.cyl(.083,.083,.371,tram,[0,0,0],across,8)
    for(const s of [-1,1]){
      twig(l,honey,[s*.171,0,0],[s*.371,0,0],.123,.013,7)
      l.box(.441,.039,.151,cream,[0,s*.093,0])
    }
  },{cast:false,emission:w.lens(w=>.821+.317*heat(w)),motion:(_w,o)=>{o.position.set(x,y+lift,0)}})
  w.piece('Red weft',pins,(_b,l)=>{
    twig(l,crimson,[0,0,0],[0,1,0],.031,.031,5)
  },{cast:false,emission:yarn,motion:(_w,o)=>{
    const start=Math.max(-selvedge,Math.min(x,selvedge))
    const dx=x-start,dy=lift-pitch*.5-.107
    const dz=Math.sign(x)*gap*(pitch*.5/lift)*smooth(selvedge,2.173,Math.abs(x))
    o.position.set(start,y+pitch*.5,-dz)
    o.rotation.set(Math.atan2(dz,Math.hypot(dx,dy)),0,Math.atan2(-dx,dy),'ZXY')
    o.scale.y=Math.hypot(dx,dy,dz)
  }})
}

export const redThreadDepot:Place={
  number:109,id:'zabey-lerochka-sneg',name:'Red Thread Depot',accent:'#ff5061',duration:144.923,
  description:'A cream-trimmed tram rolls between two spools of scarlet thread above a garden of seven roses in the snow.',
  setting:{
    light:[[0x484163,0xcebec6,0x848394,0xffcebc,.717,.167],[0x411a42,0xf34f61,0x8a354e,0xff7461,.843,.191],
      [0x182458,0x8473ab,0x363758,0x92bff1,.913,.139]],ground:['snow',0x857a8f,0xe0cbd4],horizon:['city',0x272440,0x63485f],
    sky:'moon',disc:.083,air:'snow',lamps:'platform',wet:.791,haze:4.719,bearing:1.237,overcast:.63,changes:[.139,.231,.657,.791],
  },
  *build(w){
    const sites=w.row(p=>p.feature()&&p.at(41.317,p.sign*12.71,1,-.217,p.outer?.137:-.137))
    w.assembly(sites,179)
    cars(w,sites)
    bobbins(w,sites)
    yield
    hangingGarden(w,sites)
    apartments(w,w.row((p,r)=>!p.feature()&&p.at(39.31,p.sign*7.13,r.range(.831,1.317),-.23)),
      {wall:0x916772,band:iron,trim:green,pane:honey,floors:5,bays:7,bright:.31,power:heat})
    orchard(w,belt(w,2,59.719,7.31,.791,1.617),iron,[cream,silver,shadow],crimson,true)
    winterLoom(w)
    mist(w,0xc19bd7,.231,w=>.391+.517*frost(w))
    w.play(w=>{w.brush.sparks.value=frost(w)})
  },
}
