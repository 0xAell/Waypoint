import {Builder} from '../core/builder'
import {Rng} from '../core/math'
import {elevation,FIFTH,half,MADISON} from '../manhattan/line'
import type {Box} from '../world/colliders'
import type {Site} from './site'
import {pin,rod,scatter,type Pin} from './props'
import {basket,hydrant,metalwork} from './utility'

const ink=0x24313c,copper=0xb67e50,ivory=0xebe1c3,snow=0xf5f9ff

/** Warm service lights beneath the snow and amber pathfinders on Orison.
 * The same collider is kept even when the lamp design changes. */
function standard(site:Site,posts:Pin[],paint:ReturnType<typeof metalwork>){
  const b=new Builder('indexed'),l=new Builder('indexed')
  const {place}=site
  const old=place==='past',winter=place==='alpine',salt=place==='tide'
  const warmth=old?0xffcb78:winter?0xffc271:salt?0x75fff4:place==='ember'?0xff9d49:0xe5ffff
  const metal=old?0x264041:ink
  const glow=1.84+site.light.dark*1.89
  b.cyl(.136,.185,.58,metal,[0,.29,0],undefined,9)
  b.cyl(.174,.174,.085,copper,[0,.135,0],undefined,9)
  b.cyl(.153,.153,.058,ivory,[0,.556,0],undefined,9)
  if(old){
    b.lathe([[.133,.56],[.102,.84],[.083,1.1],[.073,3.73],[.119,3.85],[.096,3.99],[.053,4.09]],metal,undefined,undefined,8)
    b.cyl(.121,.121,.15,copper,[0,3.78,0],undefined,10)
    b.torus(.35,.043,metal,[.35,4.06,0])
    b.torus(.174,.04,metal,[.765,4.49,0])
    rod(b,[-.32,4.39,0],[1.41,4.39,0],.054,metal)
    for(const x of [-.225,1.29]){
      b.cyl(.216,.094,.117,copper,[x,4.49,0])
      l.ball(.249,warmth,[x,4.81,0],[1,1.29,1],12,glow)
      b.cyl(.064,.153,.135,metal,[x,5.14,0],undefined,8)
    }
  }else if(winter){
    b.box(.213,4.69,.211,0x78523b,[0,2.63,0])
    b.box(.063,4.27,.216,0x573d33,[-.044,2.63,0])
    for(const y of [.81,3.72,4.59])b.box(.231,.129,.224,metal,[0,y,0])
    b.box(1.99,.166,.182,0x7f573a,[.701,4.71,0])
    b.box(2.08,.126,.23,snow,[.705,4.842,0])
    rod(b,[0,3.78,0],[.92,4.62,0],.081,0x724933,4)
    b.cyl(.084,.084,.32,metal,[1.328,4.58,0])
    b.cyl(.085,.402,.23,metal,[1.328,4.422,0],undefined,8)
    b.cyl(.06,.418,.161,snow,[1.328,4.49,0],undefined,8)
    l.cyl(.28,.185,.44,warmth,[1.328,4.105,0],undefined,7,glow)
    b.cyl(.22,.086,.17,metal,[1.328,3.829,0],undefined,8)
    for(const sign of [-1,1]){
      rod(b,[1.328+sign*.185,4.333,.185],[1.328+sign*.13,3.89,.13],.021,metal)
      b.cone(.047,.29,snow,[1.68,4.24,.081*sign],[0,0,Math.PI],6)
    }
    b.box(.072,.13,.061,0xc25137,[-.139,1.44,0])
  }else if(place==='future'){
    b.box(.126,5.2,.191,0xcedbe4,[0,2.78,0])
    b.box(.06,4.9,.195,0x28516a,[-.062,2.82,0])
    for(let j=0;j<8;j++){
      const step=(i:number):[number,number,number]=>[1.4*(1-Math.cos(i*.196)),5.31+Math.sin(i*.196),0]
      rod(b,step(j),step(j+1),.089,0xdee8ef)
      const a=step(j),e=step(j+1)
      rod(l,[a[0],a[1],.085],[e[0],e[1],.085],.023,warmth)
    }
    b.box(1.21,.124,.258,0x447588,[1.84,6.32,0])
    l.box(1.28,.052,.217,warmth,[1.81,6.235,0],undefined,glow)
    l.box(.022,2.28,.198,0x73ffff,[.018,2.73,0],undefined,1.3)
  }else{
    const mast=salt?0x487478:0x91705c
    b.cyl(.077,.112,3.86,mast,[0,2.25,0],undefined,9)
    b.cyl(.142,.142,.28,ink,[0,3.24,0])
    for(const y of [.81,1.14,1.49])b.cyl(.108,.115,.136,0xf1b340,[0,y,0],undefined,7)
    b.cyl(.273,.111,.189,mast,[0,4.19,0])
    for(const sign of [-1,1]){
      const x=sign*.207
      b.cyl(.072,.19,.21,mast,[x,4.998,0])
      l.cyl(.13,.127,.705,warmth,[x,4.589,0],undefined,8,glow)
      b.cyl(.17,.17,.044,ink,[x,4.507,0])
    }
    b.box(.611,.075,.17,ink,[0,4.301,0])
    if(salt){
      b.cyl(.029,.035,.81,ink,[0,5.202,0])
      l.ball(.085,0xff6c42,[0,5.648,0],1,8,glow)
    }else{
      b.box(.248,1.19,.472,0x775649,[0,2.036,0])
      b.box(.26,.92,.344,ink,[0,2.054,0])
      for(let j=0;j<5;j++)l.box(.266,.036,.277,warmth,[0,1.751+j*.136,0],undefined,.55)
    }
  }
  scatter(site,'Lamp standards',b,paint,posts,{far:147,cast:true,mirror:true})
  scatter(site,'Lantern glass',l,site.lit,posts,{far:161,mirror:true})
}

export interface Furniture {
  timber:Pin[]
  lamps:Pin[]
  footings:Pin[]
}

/** Re-use physical locations, including retired objects. Trees which
 * would obscure the lake become low wooden snow markers by the kerb. */
export function fixtures(site:Site,colliders:Box[]):Furniture{
  const rng=new Rng(63986)
  const lamps:Pin[]=[],timber:Pin[]=[],low:Pin[]=[],plugs:Pin[]=[],bins:Pin[]=[]
  for(const box of colliders){
    const {x,z,hx,hz,surface}=box
    if(hx>.56||hz>.56||surface==='glass'||surface==='masonry')continue
    const center=x<70?FIFTH:MADISON
    const curb=Math.abs(x-center)-half(center)
    if(curb<.18||curb>4.04)continue
    const h=elevation(z)+.17
    const base=pin(x,h,z,x<center?0:Math.PI,1,undefined,box)
    if(surface==='metal'&&Math.abs(hx-.15)<.002){
      lamps.push(base)
    }else if(surface==='timber'&&Math.abs(hx-.23)<.003){
      const high=site.place!=='alpine'||(x<-6.2?rng.chance(.19):rng.chance(.67))
      if(high){
        const scale=rng.range(.72,1.23)
        timber.push(pin(x,h,z,rng.next()*6.28,[scale,scale*rng.range(.88,1.13),scale],undefined,box))
      }else low.push(base)
    }else if(box.breakable?.kind==='hydrant'||(surface==='metal'&&Math.abs(hx-.19)<.002))plugs.push(base)
    else bins.push(base)
  }
  const paint=metalwork(site)
  standard(site,lamps,paint)
  const pole=new Builder('indexed')
  pole.box(.351,1.14,.355,0x4f4035,[0,.574,0])
  pole.box(.368,.145,.367,0xb34120,[0,.86,0])
  pole.box(.382,.179,.381,0xeae9d9,[0,1.032,0])
  pole.ball(.22,snow,[0,1.132,0],[1,.49,1],7)
  scatter(site,'Roadside markers',pole,paint,low,{far:96,cast:true,mirror:true})
  scatter(site,'Insulated valves',hydrant(site.place),paint,plugs,{far:104,cast:true,mirror:true})
  scatter(site,'Litter tins',basket(site.place),paint,bins,{far:99,cast:true,mirror:true})
  return {timber,lamps,footings:[...low,...plugs,...bins]}
}
