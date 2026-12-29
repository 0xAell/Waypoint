import type {Builder} from '../core/builder'
import {Rng} from '../core/math'
import type {Entry} from './addresses'
import {bent,canopy,door,masonry} from './journal'
import type {Leaf} from './rooms'
import type {Stall} from './sidewalk'
import {PI,ink,iron,linen,paper,rod,steel} from './joinery'

const bronze='#644937',brass='#b58d53',timber='#7b4d32'
const facets=['#d7e5de','#8199a3','#aabfc1','#b4d5dc','#718389']
const rubble=['#86745d','#b39b7d','#84553b','#b77553','#745e4c','#a39079']
const sides=[-1,1]

// Keep broken glass thin and angular. The low material left on the floor
// no longer blocks the player through an opening.
export function shards(e:Entry,p:Leaf,b:Builder,bits:number,h:number){
  const rng=new Rng(e.id*31+p.bit)
  const count=Math.max(13,Math.ceil(p.w*31))
  for(let k=0;k<count;k++){
    const size=rng.range(.018,.097)
    const z=rng.range(-.91,.086)
    const u=p.u+p.w*rng.range(-.481,.481)
    b.cone(size,.011,rng.pick(facets),[u,rng.range(.009,.025),z],[.088,rng.range(0,6.28),-.066],3)
    if(k%9===0)b.box(size*1.71,.006,.009,'#ebf3e9',[u,.022,z],[.013,rng.next()*5,.06])
  }
  if(bits&masonry)return
  const w=p.w
  if(p.bit!==door){
    b.box(w,.18,.143,bronze,[p.u,.091,-.016])
    b.box(w,.036,.129,brass,[p.u,.176,-.016])
    for(let j=0;j<Math.floor(w*6);j++){
      const height=rng.range(.028,.23),x=p.u+w*rng.range(-.466,.466)
      b.cone(.037,height,rng.pick(facets),[x,.19+height*.5,-.013],[0,.37,rng.range(-.16,.31)],3)
    }
  }
  if(!(bits&bent)){
    b.box(w,.06,.081,bronze,[p.u,h-.048,-.077])
    for(let i=0;i<w*4;i++){
      const size=rng.range(.063,.37)
      b.cone(.049,size,rng.pick(facets),[p.u+rng.range(-w*.42,w*.42),h-.04-size*.5,-.067],[Math.PI,.81,.156],3)
    }
    if(p.bit===door)for(const s of sides){
      b.box(.048,.483,.065,brass,[p.u+s*.166,.037,-.231],[Math.PI*.5,.61*s,.43])
      b.box(.157,.064,.038,bronze,[p.u+s*.166,.047,-.178],[0,.44*s,0])
    }
  }
}

export function twisted(e:Entry,b:Builder,bits:number,y:number){
  const rng=new Rng(e.id*19+9926)
  const w=e.width,r=w*.5
  const fallen=bits&masonry
  if(bits&bent){
    for(const s of sides){
      const jamb=s*Math.min(e.landmark?1.025:.79,(w-.59)*.5)
      const h=fallen?.23:rng.range(.63,1.33)
      b.box(.097,h,.133,bronze,[jamb+s*.06,h*.5,.01],[.047,0,-s*.13])
      b.box(.029,h*.91,.03,brass,[jamb+s*.062,h*.5,.09],[.028,0,-s*.138])
      if(!fallen){
        b.box(.093,.316,.113,bronze,[jamb,y-.15,-.04],[0,0,s*.11])
        b.box(.073,.57,.123,bronze,[jamb+s*.164,y-.516,-.071],[.143,0,s*.64])
      }
      b.box(.081,.066,Math.min(1.81,w*.37),bronze,[s*w*.274,.058,-.568],[.009,-.71*s,.071])
    }
  }
  if(bits&canopy){
    // The valance tears at a bracket, leaving one long fold and one
    // short end. Both fall clear of the middle of even the smallest lobby.
    for(const s of sides){
      const side=s*(e.id%2?1:-1)
      const span=Math.min(w*rng.range(.205,.31),side<0?2.1:1.16)
      const x=s*r*rng.range(.59,.68),z=rng.range(-.24,-.04)
      const skew=-rng.range(.14,.49)*s
      b.box(span,.073,.38,bronze,[x,.049,z],[.06,skew,.032])
      b.box(span*.77,.032,.42,'#473e37',[x+s*.033,.095,z],[.095,skew,.028])
      for(let j=0;j<4;j++)b.box(.044,.047,.621,j%2?bronze:brass,
        [x+rng.range(-.19,.13),.137,z+.052],[.118,rng.range(-.4,1.16),.039])
    }
    const top=e.height-y
    if(top<1){
      const count=Math.ceil(w/.27),h=Math.min(.097,top*.25)
      const gap=rng.range(-r*.5,r*.5)
      b.box(w,top*.47,.145,'#746258',[0,e.height-top*.235,-.054])
      for(let row=0;row<5;row++)for(let i=0;i<count;i++){
        const x=(i+.5+(row%2)*.367)*w/count-r
        const broken=1-Math.min(1,Math.abs(x-gap)/(w*.52))
        if(row>=1+4*(1-broken)+rng.range(-.53,.92))continue
        b.box(w/count-.009,h-.008,.174,rng.pick(['#9c654a','#83412e','#8d654e','#864a33']),
          [x,e.height-(row+.5)*h,-.027+rng.range(-.009,.021)],
          [rng.range(-.039,.096),rng.range(-.023,.04),row>1?rng.range(-.072,.104):0])
      }
      for(const side of sides){
        const span=rng.range(.34,.66)*r
        b.box(span,.081,.119,bronze,[side*(r-span*.5),y+.155,-.012],[.058,.042,side*.128])
      }
    }
  }
  if(!fallen)return
  b.box(w,.093,.237,'#382c29',[0,y+.179,-.028])
  for(const s of sides){
    for(let i=0;i<11;i++){
      const h=rng.range(.049,.214)
      const x=s*(r-rng.range(.079,.583))
      b.box(.15,h,.203,rng.pick(rubble),[x,y+.164-h*.5,.018],[.064,.071,rng.range(-.297,.46)])
    }
    for(let i=0;i<42;i++){
      const u=s*(r-rng.range(.04,Math.min(1.33,r*.72)))
      const z=rng.range(-.741,.093),size=rng.range(.023,.167)
      const h=(.28+Math.abs(u)/r*.69)*size
      const level=(r-Math.abs(u))<.45?.138:.014
      b.box(size*1.16,h,size*.75,rng.pick(rubble),
        [u,h*.46+rng.range(.005,level),z],[rng.range(-.28,.29),rng.next()*5,rng.range(-.34,.39)])
    }
  }
}

export function splinters(e:Entry,p:Stall,b:Builder){
  const rng=new Rng(e.id+p.bit*31)
  const x=p.u,z=-p.d
  const loose=['#653e2b','#cd9f70','#9a6f51','#604233','#d09956']
  if(p.model==='cycle'){
    for(const s of sides){
      b.torus(.304,.031,ink,[x+s*.419,.106,z],[PI*.5+.16*s,0,.128*s])
      b.torus(.274,.012,steel,[x+s*.419,.106,z],[PI*.5+.16*s,0,.128*s])
      rod(b,[x+s*.419,.105,z],[x,.18,z+s*.191],.027,iron)
    }
    b.box(.611,.046,.047,'#7f3d32',[x,.204,z],[.117,.681,.13])
    b.box(.171,.043,.074,bronze,[x+.132,.064,z+.177],[.038,.49,.116])
    return
  }
  if(p.model==='press'||p.model==='post'){
    const blue=p.model==='post'
    b.box(.59,.238,.487,blue?'#254b67':'#98602a',[x,.14,z],[.084,.097,.051])
    b.box(.5,.069,.391,ink,[x+.076,.272,z],[.073,.327,.195])
    for(let j=0;j<17;j++){
      const u=rng.range(-.42,.42),v=rng.range(-.12,.416)
      b.box(.142,.012,.091,j%2?paper:linen,[x+u,Math.abs(u)<.299&&v<.25?.381:.026,z+v],
        [rng.range(-.163,.14),rng.range(-1.1,1.1),rng.range(-.041,.124)])
    }
    return
  }
  if(p.part==='planter'){
    for(let i=0;i<14;i++){
      const u=x+rng.range(-.27,.27),v=z+rng.range(-.33,.27)
      b.cone(.088,.047,rng.pick(['#96502f','#b76d3d','#643723']),[u,.037,v],[.216,rng.next()*5,.283],4)
      b.box(.035,.031,.133,rng.pick(['#385a35','#709148']),[u,.068,v],[.188,rng.next()*5,.068])
    }
    return
  }
  for(let i=0;i<5;i++){
    const width=Math.min(p.l*.91,rng.range(.52,1.61))
    b.box(p.w*.473,.065,width,timber,
      [x+rng.range(-.21,.21),.058+i*.026,z+rng.range(-p.hz*.641,p.hz*.641)],
      [rng.range(-.083,.074),rng.range(-.49,.56),rng.range(-.31,.29)])
  }
  if(e.kind==='books'||e.kind==='post'||e.kind==='music'){
    for(let i=0;i<9;i++)b.box(.191,.039,.181,rng.pick(['#7c3e36','#435855','#d9b681','#2c303e']),
      [x+rng.range(-.39,.39),.215,z+rng.range(-p.hz,p.hz)],[.081,rng.next()*3,.038])
  }
  if(e.kind==='bakery'||e.kind==='market'){
    for(let i=0;i<15;i++){
      const u=x+rng.range(-.39,.39),v=z+rng.range(-p.hz,p.hz)
      b.ball(.074,e.kind==='market'?'#954832':'#b5652e',[u,.146,v],e.kind==='market'?1:[1.28,.78,.94],7)
    }
  }
  for(let i=0;i<23;i++){
    b.box(rng.range(.081,.396),rng.range(.018,.052),rng.range(.08,.19),rng.pick(loose),
      [x+rng.range(-p.hx,p.hx),rng.range(.025,.127),z+rng.range(-p.hz,p.hz)],
      [rng.range(-.21,.27),rng.next()*Math.PI,rng.range(-.3,.29)])
  }
}
