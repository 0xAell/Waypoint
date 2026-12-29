import {Builder} from '../../core/builder'
import {Rng} from '../../core/math'
import {boulder,surface,Strokes,type Color} from './forms'
import {pigment} from './pigment'
import {tau,type Pin,type V,type World} from './world'

/** A hill has its own tilted bedding plane, beds of uneven thickness,
 * outward fractures, a breaking crown and a talus apron. Adjacent
 * fragments of the same cliff retain the large-scale tilt. */
export function granite(b:Builder,seams:Strokes,at:V,radius:V,colours:readonly Color[],seed:number,tilt=.17,split=.21){
  const r=new Rng(seed)
  const [x,y,z]=at,[rx,h,rz]=radius
  const N=21
  const offset=r.range(.1,5.4)
  const dir=Math.sign(tilt)
  const cols=Array.from({length:N},(_,i)=>{
    const a=tau*i/N+offset
    const protrusion=r.range(.82,1.11)
    const side=Math.sin(a)
    return {x:side*protrusion,z:Math.cos(a)*protrusion,top:r.range(.83,1.03)-side*tilt*.48,
      bulge:r.range(-.073,.093),colour:r.range(.76,1.16)}
  })
  const bands=[0,.12,.29,.46,.69,.85,.973,1]
  const profile=[1.03,1.09,1.02,.96,.91,.79,.57,.003]
  const levels=bands.map((t,i)=>cols.map(({x:a,z:c,top,bulge})=>{
    const spread=profile[i]+r.range(-.041,.041)+bulge*Math.cos(t*9.47)
    const localY=t*top+(i===0||i===7?0:r.range(-.047,.036))
    return [x+rx*(a*spread+dir*t*split),y+h*localY,z+rz*(c*spread+.121*t)] as V
  }))
  for(let i=0;i<N;i++){
    const col=r.next()<.31?1:0
    const next=(i+1)%N
    surface(b,colours[col],1,bands.length-1,(u,v)=>{
      const j=Math.round(v*(levels.length-1))
      return levels[j][u?next:i]
    },cols[i].colour)
    for(let j=1;j<7;j++){
      if(r.next()>.239||cols[i].z<-.1)continue
      const a=levels[j][i],c=levels[j][next]
      seams.band([a[0],a[1],a[2]+.031],[c[0],c[1],c[2]+.031],[0,r.range(.016,.076),0],.36)
    }
    if(i%2===0){
      const s=r.range(.08,.29)
      boulder(b,colours[(i/2)%colours.length],[x+cols[i].x*rx,y+.043*h,z+cols[i].z*rz],
        [rx*s,h*s*.28,rz*s],i*811+seed,7)
    }
  }
}

export function escarpment(w:World,pins:Pin[],tones:readonly number[],edge:number,seed=1913,tilt=.27){
  w.piece('Faulted escarpment',pins,(b,l)=>{
    const seams=new Strokes()
    granite(b,seams,[-2.53,-2.14,0],[8.41,32.6,7.41],tones,seed,tilt)
    granite(b,seams,[5.61,-2.06,-2.47],[5.28,24.57,7.66],tones,seed+1,tilt*.81)
    granite(b,seams,[1.17,-2.67,4.1],[5.71,19.31,4.34],tones,seed+2,tilt,.083)
    granite(b,seams,[-6.26,-1.691,6.6],[4.17,9.41,4.17],tones,seed+3,tilt*.39,.094)
    seams.merge(l,edge,.55)
  },{far:397,pigment:pigment(w,'stone')})
}
