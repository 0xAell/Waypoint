import type {Builder} from '../../core/builder'
import {hoop,rod,stem,surface,twig} from './forms'
import {tilt,type V} from './world'

const bridle=0x53312d,brass=0xca9054,ivory=0xffdda1
/** Local +X faces the horse's head. The pommel is at the withers,
 * the cantle rises behind the seat and both flaps follow the barrel. */
export function saddle(b:Builder,hide:number,trim:number,cloth:number){
  function clothPoint(u:number,v:number):V{
    const side=v*2-1,x=(u-.5)*1.731
    const z=.597*Math.sin(1.471*side)
    return [x,.081-.63*side*side+.083*x*x,z]
  }
  surface(b,cloth,11,19,clothPoint,1.33)
  for(const v of [.013,.987])stem(b,trim,t=>clothPoint(t,v),.031,13,5)
  for(const u of [.013,.987])stem(b,trim,t=>clothPoint(u,t),.031,15,5)
  surface(b,hide,17,11,(u,v)=>{
    const x=u*2-1,z=v*2-1
    return [x*.697,.171+.179*x*x+.137*Math.max(0,-x)**4-.131*z*z,.391*z]
  })
  for(const s of [-1,1]){
    surface(b,hide,11,13,(u,v)=>{
      const x=.547*(2*u-1)
      return [x,.133+.41*x*x-v*(.491+.113*Math.sin(Math.PI*u)),s*(.313+.319*Math.sin(v*1.57))]
    })
    stem(b,brass,t=>[.547*(2*t-1),-.309+.437*(t-.5)**2-.139*Math.sin(Math.PI*t),s*.63],.021,13,5)
    for(let j=0;j<6;j++)b.ball(.027,ivory,[-.391+j*.159,-.203,s*.593],1,6)
    b.box(.163,.713,.079,bridle,[-.341,-.217,.531*s],[.317*s,0,.137])
    b.box(.179,.093,.091,brass,[-.331,-.177,.587*s])
  }
  b.ball(.157,hide,[.561,.311,0],[.973,1.137,2.43],11)
  b.ball(.173,hide,[-.621,.391,0],[.813,.947,2.591],11)
  twig(b,bridle,[.579,.319,0],[.661,.593,0],.099,.063,7)
  b.cyl(.137,.127,.061,brass,[.663,.607,0],tilt(-.231),11)
  stem(b,trim,t=>[-.711,.437+.097*Math.sin(t*Math.PI),.391*(2*t-1)],.031,13,6)
}
export function stirrup(b:Builder,metal:number,leather:number){
  b.box(.151,.893,.067,leather,[0,-.431,0])
  for(let i=0;i<7;i++)b.ball(.017,0x2d1921,[0,-.097-.087*i,.031],1,5)
  for(const s of [-1,1])rod(b,[s*.181,-1.307,0],[s*.117,-1.071,0],.039,metal)
  hoop(b,metal,0,-1.107,0,.131,.213,.031,0,Math.PI,1,11)
  hoop(b,brass,0,-.849,0,.091,.069,.021,0,6.283,1,9)
  b.box(.409,.061,.157,metal,[0,-1.311,0])
  for(let j=0;j<8;j++)b.box(.017,.071,.163,bridle,[-.161+.046*j,-1.307,0])
}
