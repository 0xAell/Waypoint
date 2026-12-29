import * as T from 'three'
import {Builder} from '../../core/builder'
import {FIFTH,MADISON,half,elevation} from '../../manhattan/line'
import {lightOnStreet} from '../../elsewhere/light'
import {scatter} from '../../elsewhere/props'
import {hydrant,basket} from '../../elsewhere/utility'
import type {Box} from '../../world/colliders'
import {pin,tau,tilt,type Pin,type World} from './world'
import {rod,stem} from './forms'
import {halos} from './air'
import {pigment} from './pigment'

const brass=0xc79457,iron=0x303d47,green=0x295954,cream=0xdfcda7,umber=0x754535

function lampGlass(w:World){
  const style=w.setting.lamps
  if(style==='hoop')return w.accent.clone()
  const old=style==='gas'||style==='copper'||style==='lantern'
  const timber=style==='bough'||style==='frost'||style==='dock'
  return new T.Color(old?0xffbf73:timber?0xffd99c:0xffe6be).lerp(w.accent,old?.14:timber?.26:.59)
}

function lamp(w:World,posts:Pin[],b:Builder,l:Builder){
  const style=w.setting.lamps
  const old=style==='gas'||style==='copper'||style==='lantern'
  const wood=style==='bough'||style==='frost'||style==='dock'
  const colour=old?green:wood?umber:iron
  const light=lampGlass(w)
  const radius=style==='gas'?.139:.111
  b.cyl(.17,.193,.48,colour,[0,.241,0],undefined,9)
  b.cyl(.181,.184,.074,brass,[0,.162,0],undefined,9)
  b.cyl(radius,.138,3.94,colour,[0,2.43,0],undefined,8)
  for(const y of [.53,.71,3.86,4.24])b.cyl(radius+.025,radius+.029,.086,old?brass:cream,[0,y,0],undefined,8)
  if(old){
    const span=style==='lantern'?.64:1.29
    rod(b,[-.29,4.41,0],[span+.28,4.41,0],.056,green)
    stem(b,brass,u=>[span*(1-Math.cos(Math.PI*u*.5)),3.69+.72*Math.sin(Math.PI*u*.5),0],.036,11,5)
    for(const x of style==='copper'?[.128,span]:[span]){
      if(style==='lantern'){
        b.cyl(.031,.031,.36,iron,[x,4.27,0])
        b.cyl(.138,.366,.163,iron,[x,4.068,0],undefined,8)
        l.cyl(.263,.184,.453,light,[x,3.78,0],undefined,8,2.16)
        b.cyl(.231,.118,.115,brass,[x,3.504,0],undefined,8)
        b.ball(.061,iron,[x,3.412,0],1,6)
      }else{
        b.cyl(.192,.074,.152,brass,[x,4.54,0],undefined,6)
        l.cyl(.242,.154,.551,light,[x,4.87,0],undefined,6,2.17)
        for(let j=0;j<6;j++){
          const a=j*tau/6
          rod(b,[x+.171*Math.sin(a),4.55,.171*Math.cos(a)],[x+.263*Math.sin(a),5.14,.263*Math.cos(a)],.018,green,4)
        }
        b.cyl(.098,.307,.228,colour,[x,5.24,0],undefined,6)
        b.ball(.078,brass,[x,5.411,0],1,6)
      }
    }
    halos(w,w.offset(posts,span,style==='lantern'?3.82:4.89,0),light,2.93,3.21,.24,w=>.34+w.site.light.dark,152)
  }else if(wood){
    const x=style==='dock'?.273:1.19
    b.box(1.96,.19,.221,colour,[.66,4.51,0])
    rod(b,[0,3.53,0],[1.02,4.45,0],.078,colour,4)
    if(style==='frost')b.box(2.07,.134,.299,0xe1f2ff,[.649,4.652,0])
    b.cyl(.054,.036,.364,iron,[x,4.34,0],undefined,7)
    b.box(.539,.181,.417,iron,[x,4.141,0])
    b.box(.587,.051,.479,brass,[x,4.071,0])
    l.box(.351,.423,.353,light,[x,3.849,0],undefined,2.71)
    b.box(.421,.087,.397,iron,[x,3.641,0])
    if(style==='dock'){
      b.cyl(.069,.072,.719,iron,[1.34,4.61,0],undefined,7)
      l.ball(.108,w.accent,[1.34,5.024,0],1,8,1.71)
      for(const y of [1.14,1.47,1.81])b.cyl(.161,.161,.159,cream,[0,y,0],undefined,7)
    }
    halos(w,w.offset(posts,x,3.94,0),light,2.23,2.93,.31,w=>.24+w.site.light.dark)
  }else if(style==='arc'||style==='hoop'){
    stem(b,iron,t=>[1.411*(1-Math.cos(Math.PI*t*.5)),4.38+1.67*Math.sin(Math.PI*t*.5),0],.116)
    if(style==='hoop'){
      b.torus(.589,.078,iron,[1.46,5.472,0])
      l.torus(.487,.037,w.accent,[1.46,5.47,0],undefined,tau,2.39)
    }else{
      l.box(1.36,.083,.236,light,[1.98,5.94,0],undefined,2.58)
      b.box(1.459,.128,.256,iron,[1.971,6.06,0])
    }
    halos(w,w.offset(posts,1.64,5.71,0),light,3.16,3.16,.19,w=>.37+w.site.light.dark)
  }else{
    const x=style==='platform'?1.26:1.83
    const rise=style==='boulevard'?.4:.082
    b.cyl(.081,.117,2.351,iron,[0,5.569,0])
    b.box(x+.62,.16,.194,iron,[x*.5-.084,6.686+rise*.47,0],tilt(rise/x))
    if(style==='platform')rod(b,[0,5.37,0],[x,6.69,0],.058,iron,5)
    if(style==='relay'){
      for(let j=0;j<3;j++)l.box(.17,.831,.096,w.accent,[0,1.411+j*.93,.093],undefined,.84)
      b.box(.081,1.39,.372,brass,[-.14,2.72,0])
    }
    if(style==='mast')b.cyl(.066,.134,1.44,iron,[0,7.293,0],undefined,7)
    b.box(.99,.181,.442,iron,[x,6.638+rise,0])
    l.box(.83,.129,.376,light,[x,6.51+rise,0],undefined,2.28)
    halos(w,w.offset(posts,x,6.4+rise,0),light,3.09,2.31,.31,w=>.24+w.site.light.dark)
  }
}

/** These are exactly the small metal/timber contacts kept by Voyage.
 * Each visible instance owns its original breakable proxy, so knocking
 * over a post removes its light and its shadow in the same update. */
export function kerbs(w:World,boxes:Box[]){
  const {site,setting:s}=w
  const lamps:Pin[]=[],posts:Pin[]=[],plugs:Pin[]=[],bins:Pin[]=[]
  for(const box of boxes){
    const {x,z,surface,hx,hz}=box
    const centre=x<70?FIFTH:MADISON
    const d=Math.abs(x-centre)-half(centre)
    if(hx>.56||hz>.56||surface==='glass'||surface==='masonry'||d<.18||d>4.04)continue
    const p=pin(x,elevation(z)+.17,z,x<centre?0:Math.PI,1,undefined,box)
    if(surface==='metal'&&Math.abs(hx-.15)<.002){
      // Short arms light the pavement. This also keeps them above the
      // kerb and clear of the camera just behind the moving bus.
      if(['dock','bough','frost','gas','copper','lantern','hoop'].includes(s.lamps))
        p.matrix.multiply(new T.Matrix4().makeRotationY(Math.PI))
      lamps.push(p)
    }
    else if(surface==='timber'&&Math.abs(hx-.23)<.003)posts.push(p)
    else if(box.breakable?.kind==='hydrant'||(surface==='metal'&&Math.abs(hx-.19)<.002))plugs.push(p)
    else bins.push(p)
  }
  const cold=s.ground[0]==='snow'||s.ground[0]==='ice'
  const old=s.lamps==='gas'||s.lamps==='lantern'||s.lamps==='copper'
  const theme=cold?'alpine':old?'past':s.lamps==='dock'?'tide':'future'
  const finish=pigment(w,'foil')
  scatter(site,'Hydrants',hydrant(theme),finish,plugs,{far:132,cast:true})
  scatter(site,'Waste baskets',basket(theme),finish,bins,{far:113,cast:true})
  w.piece('Kerb lamp · '+s.lamps,lamps,(b,l)=>lamp(w,lamps,b,l),{far:207,pigment:finish})
  w.piece('Guide posts',posts,(b,l)=>{
    const shade=old?green:iron
    b.cyl(.184,.231,.931,shade,[0,.451,0],undefined,8)
    for(const y of [.157,.741])b.cyl(.228,.229,.093,brass,[0,y,0],undefined,8)
    b.cyl(.207,.227,.107,shade,[0,.971,0],undefined,8)
    l.cyl(.184,.187,.083,w.accent,[0,.859,0],undefined,8,.91)
    if(cold)b.ball(.226,0xe3f6ff,[0,1.033,0],[1,.37,1],7)
    else if(old)b.ball(.137,brass,[0,1.08,0],1,7)
  },{far:105,pigment:finish})
  lightOnStreet(site,lamps,[...posts,...bins,...plugs])
  // The shared street provides the projections. Replace its fixed harbour
  // colour with this route's glass and fade the pools as daylight arrives.
  if(site.mode){
    const pools=site.root.getObjectByName('Pools of light') as T.InstancedMesh<T.BufferGeometry,T.MeshBasicMaterial>
    const glass=pools.material
    glass.color.copy(lampGlass(w))
    w.play(()=>{glass.opacity=.013+.204*site.light.dark})
  }
}
