import type {Builder} from '../../core/builder'
import {hoop,stem,surface,type Color} from './forms'
import {tau,type V} from './world'

/** A closed pillow with pinched corners and a sewn edge along the
 * equator. The tufts sit in small dimples rather than on a rigid plane. */
export function cushion(b:Builder,cloth:Color,seam:Color,at:V,x:number,y:number,z:number,fold=.041){
  function pad(u:number,v:number,s:number):V{
    const a=u*2-1,c=v*2-1
    const bulge=Math.sqrt(Math.max(0,(1-a**4)*(1-c**4)))
    const dent=Math.exp(-14*(a*a+c*c))
    const rise=bulge*(1-.31*dent+.063*Math.sin(a*6+c*7))
    return [at[0]+x*a*(.907+.094*c*c),at[1]+y*rise*s+fold*(a*c+Math.sin(3.91*a+c)),at[2]+z*c*(.923+.077*a*a)]
  }
  for(const s of [-1,1])surface(b,cloth,12,8,(u,v)=>pad(u,v,s))
  for(const t of [0,1]){
    stem(b,seam,u=>pad(u,t,1),.041,11,4)
    stem(b,seam,v=>pad(t,v,1),.041,11,4)
  }
  b.ball(.083,seam,pad(.5,.5,1),[1,.41,1],6)
}

export function slipper(b:Builder,cloth:Color,sole:Color){
  b.ball(.69,sole,[0,.193,0],[1.63,.27,.711],9)
  b.ball(.71,cloth,[.37,.43,0],[1.097,.37,.69],9)
  b.ball(.53,cloth,[-.49,.573,0],[.91,.921,.773],8)
  b.cyl(.387,.431,.491,cloth,[-.504,.827,0],undefined,12)
  b.cyl(.31,.31,.079,0x17233a,[-.51,1.057,0],undefined,12)
  for(const s of [-1,1]){
    for(let i=0;i<4;i++){
      const x=-.41+i*.183
      const y=.91-.084*i
      stem(b,sole,t=>[x+t*.09,y+.061*Math.sin(t*Math.PI),s*.391*(1-t)],.037,4,4)
    }
    hoop(b,sole,-.53,.67,s*.414,.164,.164,.043,0,tau,1,9)
  }
}
