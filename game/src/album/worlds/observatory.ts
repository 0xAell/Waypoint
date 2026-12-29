import * as T from 'three'
import type {Builder} from '../../core/builder'
import {hoop,rod,stem,Strokes,surface} from './forms'
import {pigment} from './pigment'
import {tau,up,type Pin,type World} from './world'

const amber=0xf5b148,brass=0xa67341

export function pendulums(w:World,pins:Pin[],level:(w:World)=>number){
  w.piece('Star pendulums',pins,(b,l)=>{
    rod(b,[0,0,0],[0,-1.739,0],.043,brass)
    b.cyl(.157,.157,.491,brass,[0,-.071,0],up,9)
    hoop(b,brass,0,-1.739,0,.727,.727,.063)
    hoop(l,amber,0,-1.739,.027,.637,.637,.019)
    const spokes=new Strokes()
    for(let i=0;i<8;i++){
      const a=i*tau/8,r=i%2?.331:.659
      spokes.line([0,-1.739,.071],[r*Math.sin(a),-1.739+r*Math.cos(a),.071],.143,.061)
    }
    spokes.merge(l,0xffe1a2,1.76)
    l.ball(.113,0xffffff,[0,-1.739,.149],1,7,1.41)
  },{far:179,pigment:pigment(w,'foil'),emission:w.lens(w=>.791+level(w)),
    motion:(w,o,f)=>{o.rotation.z=.569*Math.sin(w.t*1.491+f)*level(w)}})
}

/** Eight offset metal leaves turn around individual pivots on the
 * diaphragm. Optical blades stay in front of the illuminated roundel. */
export function iris(w:World,lenses:Pin[],aperture:(w:World)=>number){
  const points:Pin[]=[]
  for(const lens of lenses)for(let i=0;i<8;i++){
    const pivot=lens.matrix.clone().multiply(new T.Matrix4().makeRotationZ(i*tau/8))
    pivot.multiply(new T.Matrix4().makeTranslation(0,3.53,.71+i*.021))
    points.push({matrix:pivot,assembly:lens.assembly})
  }
  w.piece('Aperture leaves',points,(b,l)=>{
    surface(b,0x202e42,7,7,(u,v)=>[u*1.947*(1-.817*v)-v*.341,
      -.159-v*3.44+.461*Math.sin(v*Math.PI)*u-.389*u,.011])
    stem(b,brass,t=>[-.341*t,-.159-t*3.44,.067],.041,9,4)
    b.cyl(.189,.189,.139,brass,[0,0,.111],up,8)
    l.cyl(.079,.079,.143,amber,[0,0,.127],up,7)
  },{far:184,cast:false,pigment:pigment(w,'foil'),motion:(w,o)=>{
    o.rotation.z=.161+.769*aperture(w)
  }})
}

export function archivolt(b:Builder,x:number,y:number,z:number,r:number,depth:number,colour:number){
  for(const d of [-.43,0,.43])hoop(b,colour,x,y,z+d*depth,r,r,.209,0,Math.PI,1,21)
  for(let k=0;k<16;k++){
    const a=k*Math.PI/15
    const p=x+r*Math.cos(a),h=y+r*Math.sin(a)
    rod(b,[p,h,z-.5*depth],[p,h,z+.5*depth],.124,colour,5)
  }
  stem(b,colour,t=>[x+(r+.29)*Math.sin(Math.PI*(t-.5)),y+(r+.29)*Math.cos(Math.PI*(t-.5)),z+depth*.5],.134)
}
