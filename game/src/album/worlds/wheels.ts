import type {Builder} from '../../core/builder'
import {hoop,rod,stem,twig} from './forms'
import {tau,tilt,up} from './world'

const dark=0x181927,chrome=0xe6d9b7,red=0xff3519,glass=0x234a59

export function wheel(b:Builder,x:number,y:number,z:number,r:number,s:number,spoked=false){
  b.cyl(r,r,.39*r,dark,[x,y,z],up,16)
  b.cyl(.72*r,.72*r,.42*r,spoked?glass:chrome,[x,y,z],up,14)
  b.cyl(.51*r,.51*r,.48*r,spoked?dark:0x695957,[x,y,z],up,11)
  if(spoked)for(let i=0;i<9;i++){
    const a=i*tau/9
    rod(b,[x,y,z+s*.27*r],[x+.68*r*Math.cos(a),y+.68*r*Math.sin(a),z+s*.27*r],r*.039,chrome,4)
  }
  b.cyl(.247*r,.247*r,.58*r,chrome,[x,y,z],up,9)
}

export function saloon(b:Builder,l:Builder,paint:number,taxi=false,rolling=false){
  b.box(4.89,.437,1.924,paint,[0,.629,0])
  b.box(4.49,.231,1.894,paint,[0,.921,0])
  b.box(2.474,.671,1.81,glass,[-.17,1.236,0])
  b.box(.793,.317,1.813,glass,[1.067,1.239,0],tilt(-.746))
  b.box(.526,.43,1.801,glass,[-1.393,1.181,0],tilt(.927))
  b.box(2.177,.139,1.723,paint,[-.244,1.591,0])
  for(const s of [-1,1]){
    const z=.913*s
    b.box(4.7,.087,.093,chrome,[0,.719,z+.033*s])
    b.box(.104,.719,.096,paint,[-.127,1.259,z])
    b.box(.121,.953,.113,paint,[1.073,1.273,z],tilt(.736))
    b.box(.231,.741,.116,paint,[-1.463,1.233,z],tilt(-.527))
    b.box(2.71,.079,.099,chrome,[-.117,1.013,z])
    for(const d of [-1,1]){
      b.box(.186,.061,.076,chrome,[.72*d-.35,.93,1.009*s])
      b.box(.041,.431,.047,dark,[1.217*d-.111,.692,.964*s])
      if(!rolling)wheel(b,1.613*d,.379,z,.381,s)
    }
    b.box(.274,.176,.194,paint,[1.14,1.178,z*1.1])
    l.box(.127,.21,.42,0xffe7a9,[2.414,.73,.716*s],undefined,2.49)
    l.box(.131,.239,.271,red,[-2.421,.751,.826*s],undefined,2.21)
    if(taxi){
      for(let i=0;i<14;i++)b.box(.169,.079,.024,dark,[-1.091+i*.168,.804+.079*(i%2),1.009*s])
    }
  }
  for(const d of [-1,1]){
    b.box(.191,.129,1.989,chrome,[2.393*d,.507,0])
    b.box(.126,.15,.438,dark,[2.461*d,.559,0])
  }
  b.box(.151,.29,.886,dark,[2.381,.816,0])
  for(let i=0;i<6;i++)b.box(.043,.209,.052,chrome,[2.47,.819,-.391+i*.157])
  if(taxi){
    b.box(.669,.091,1.041,dark,[-.261,1.67,0])
    l.box(.55,.28,.91,0xffba28,[-.261,1.819,0],undefined,2.29)
    for(let i=0;i<3;i++)b.box(.084,.117,.941,dark,[-.411+i*.15,1.841,0])
  }
}

export function scooter(b:Builder,l:Builder,paint=red,saddle=0x864637){
  for(const s of [-1,1]){
    for(const x of [-.773,.792])wheel(b,x,.301,.066*s,.303,s,true)
    rod(b,[.783,.346,.111*s],[.53,1.209,.111*s],.051,chrome,5)
    b.ball(.241,paint,[-.563,.547,.121*s],[2.27,1,.81],9)
    stem(b,chrome,t=>[.506,.94+.31*t,.413*s*t],.033,7)
    twig(b,dark,[.51,1.241,.344*s],[.51,1.26,.487*s],.051,.064)
    rod(b,[.53,1.226,.287*s],[.641,1.523,.426*s],.017,chrome,5)
    b.ball(.116,chrome,[.644,1.516,.429*s],[.54,.89,1],7)
  }
  b.ball(.31,paint,[-.51,.643,0],[1.73,.94,.934],10)
  b.ball(.207,saddle,[-.591,.911,0],[2.43,.531,1.121],10)
  b.box(.81,.113,.511,paint,[.071,.379,0])
  b.box(.137,.719,.453,paint,[.476,.749,0],tilt(-.19))
  b.ball(.216,paint,[.596,1.249,0],[1.21,1,1.17],9)
  l.ball(.141,0xffe69a,[.779,1.254,0],[.34,1,1],9,2.74)
  l.ball(.089,red,[-1.041,.656,0],[.49,1,1],7,1.83)
  hoop(b,paint,.79,.301,0,.349,.349,.081,.07,Math.PI-.16,1,13)
}
