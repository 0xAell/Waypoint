import * as T from 'three'
import {loft,ring,stem,twig} from './forms'
import {pigment} from './pigment'
import {across,type Pin,type World} from './world'

const ash=0xcb8d5b,beech=0xe6b476,iron=0x312137,copper=0xb75b31,gold=0xffb85a
const sizes=[
  [2.71,1.891,1.381],
  [2.93,2.117,1.491],
  [2.739,1.913,1.391],
  [2.137,1.391,1.173],
  [2.083,1.793],
]
const spread=[.133,.037,-.081,-.217]
const x=[2.479,.817,-.913,-2.471]
const y=[7.313,7.491,7.311,6.619]
const width=[.713,.737,.711,.611,.831]
const bend=[.03,.077,.149,.217]
const positions=sizes.flatMap((joints,digit)=>joints.map((length,index)=>({
  digit,index,length,base:width[digit]*(1-.097*index),tip:index===joints.length-1,
})))
export const handBones=positions.length

/** Four chains of three phalanges and an independently opposed thumb.
 * The knuckle rotations accumulate. The root of each successive piece
 * is the exact tip of the previous piece even during a scrub. */
export function handPose(side:number){
  const bones=positions.map(joint=>({...joint,p:new T.Vector3(),q:new T.Quaternion(),end:new T.Vector3()}))
  const turn=new T.Euler()
  function solve(aperture:number){
    const k=1-aperture
    for(let i=0;i<bones.length;i++){
      const bone=bones[i]
      const d=bone.digit,j=bone.index
      if(!j){
        if(d===4){
          bone.p.set(side*3.11,3.39,1.117)
          bone.q.setFromEuler(turn.set(.311+.407*k,0,side*(-.831+1.41*k),'ZXY'))
        }else{
          bone.p.set(side*x[d],y[d],.097)
          bone.q.setFromEuler(turn.set(.111+bend[d]+k*.717,0,-side*spread[d]*(1-.539*k),'ZXY'))
        }
      }else{
        const prev=bones[i-1]
        bone.p.copy(prev.end)
        if(d===4)bone.q.setFromEuler(turn.set(.03-.713*k,0,side*(.297+.951*k),'ZXY'))
        else bone.q.setFromEuler(turn.set((j===1?.217:.109)+(j===1?1.131:.683)*k,0,0))
        bone.q.premultiply(prev.q)
      }
      bone.end.set(0,bone.length,0).applyQuaternion(bone.q).add(bone.p)
    }
    return bones
  }
  return {bones,solve}
}

export const wristGap=7.73
export function handFrame(side:number){
  return new T.Matrix4().makeRotationY(side*.391).setPosition(-side*wristGap,3.219,0)
    .multiply(new T.Matrix4().makeRotationFromEuler(new T.Euler(.171,0,-side*.057)))
}
export function birchHands(w:World,pins:Pin[],opening:(w:World)=>number,light:(w:World)=>number){
  const wood=pigment(w,'wood')
  const glow=w.lens(light)
  const wrists:Pin[]=[]
  const rigs=[handPose(-1),handPose(1)]
  for(const inward of [-1,1]){
    const frame=handFrame(inward)
    const roots=pins.map(p=>({matrix:p.matrix.clone().multiply(frame)}))
    wrists.push(...roots)
    // The thumb grows out of the heel. A carved lifeline crosses the
    // palmar face and the brass pins continue around to the back.
    w.piece('Wrist and palm '+inward,roots,(b,l)=>{
      loft(b,ash,[[-1.13,2.13,1.17],[.91,2.17,1.29],[2.19,2.79,1.41],[3.73,3.13,1.371],
        [5.871,3.397,1.217],[6.831,3.271,.977],[7.317,2.471,.711,inward*.417],[7.39,.01,.01]],21)
      b.ball(1.439,ash,[inward*2.11,3.19,.71],[.971,1.39,.681],13)
      b.ball(1.11,beech,[inward*3.013,3.319,1.117],[.919,1.19,.79],11)
      for(const v of [-1,1]){
        for(let j=0;j<3;j++){
          stem(b,j===1?beech:copper,t=>{
            const a=(t-.5)*2.07
            return [inward*3.157*Math.sin(a),3.019+j*.981+.611*Math.cos(2*a)+.23*a,
              v*(1.379-.031*j)*Math.cos(a)]
          },.041,17,5)
        }
      }
      for(const h of [-.71,.173,.771]){
        ring(b,iron,0,h,0,2.31,1.39,.153)
        ring(l,gold,0,h+.19,0,2.31,1.39,.067)
      }
      for(let j=0;j<4;j++){
        const u=inward*x[j]
        b.ball(width[j],beech,[u,y[j]-.447,.119],[1.091,1.47,1.091],10)
        twig(b,beech,[u*.89,4.173,-.931],[u,y[j]-.419,-.119],.347,.69,7)
      }
    },{far:181,pigment:wood,emission:glow})
  }
  w.play(w=>{const q=opening(w);rigs[0].solve(q);rigs[1].solve(q)})
  const joints=wrists.flatMap(p=>positions.map(()=>p))
  const bone=(i:number)=>rigs[i<handBones*pins.length?0:1].bones[i%handBones]
  w.piece('Articulated fingers',joints,(b,l)=>{
    b.cyl(.91,.957,.893,beech,[0,.5,0],undefined,11)
    for(const y of [.193,.81]){
      b.cyl(1.017,1.017,.061,copper,[0,y,0],undefined,11)
      l.cyl(1.031,1.031,.017,gold,[0,y,0],undefined,11,.471)
    }
  },{far:181,pigment:wood,emission:glow,motion:(_w,o,_f,i)=>{
    const t=bone(i)
    o.position.copy(t.p)
    o.quaternion.copy(t.q)
    o.scale.set(t.base,t.length,t.base)
  }})
  w.piece('Brass pivots',joints,(b,l)=>{
    b.ball(.971,iron,[0,0,0],1,9)
    b.cyl(.611,.611,2.107,copper,[0,0,0],across,9)
    l.cyl(.297,.297,2.139,gold,[0,0,0],across,9,.791)
  },{far:181,pigment:pigment(w,'foil'),emission:glow,motion:(_w,o,_f,i)=>{
    const t=bone(i)
    o.position.copy(t.p)
    o.quaternion.copy(t.q)
    o.scale.setScalar(t.base)
  }})
  const tips=wrists.flatMap(p=>Array.from({length:5},()=>p))
  w.piece('Smooth fingertips',tips,b=>{
    b.ball(.91,beech,[0,-.117,0],[.99,1.157,1],9)
    b.ball(.617,0xf9d8a1,[0,-.389,-.697],[1,1.391,.29],8)
  },{far:181,pigment:wood,motion:(_w,o,_f,i)=>{
    const t=bone(Math.floor(i/5)*handBones+Math.min(13,3*(i%5)+2))
    o.position.copy(t.end)
    o.quaternion.copy(t.q)
    o.scale.setScalar(t.base)
  }})
}
