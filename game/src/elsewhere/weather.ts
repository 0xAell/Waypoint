import * as T from 'three'
import type {Place} from './atlas'

const light={
  past:{top:0x42709e,edge:0xffdfbb,mist:0xd3bca8,glow:0xffae61,ambient:0xffead3,ground:0xb58554,density:.0038,sun:[-.44,.28,.87]},
  future:{top:0x2872cb,edge:0xade7ff,mist:0xb4dcf4,glow:0xffedd9,ambient:0xd8f0ff,ground:0xa4a5b5,density:.0021,sun:[-.52,.39,.87]},
  alpine:{top:0x285790,edge:0xffebdb,mist:0xc9dcf1,glow:0xffc999,ambient:0xd2e7ff,ground:0xa9bcd4,density:.0019,sun:[-.65,.38,.84]},
  ember:{top:0x27152e,edge:0xff8450,mist:0xd66944,glow:0xffbe71,ambient:0xf8b6a2,ground:0x995449,density:.0027,sun:[.92,.24,-.27]},
  tide:{top:0x06224b,edge:0x6df2e5,mist:0x5bbed4,glow:0xffced8,ambient:0xa2d9ff,ground:0x40b7aa,density:.0023,sun:[-.81,.27,.41]},
} as const

export function illumination(place:Place,mode:number){
  const p=light[place],dark=mode===2?1:mode===1?.43:0
  const alien=place==='ember'||place==='tide'
  const wet=mode===1
  const color=(source:number,dusk:number,night:number,shade:number)=>{
    const to=mode===2?night:dusk
    return new T.Color(source).lerp(new T.Color(to),mode===0?0:mode===2?.76:.56)
      .multiplyScalar(mode===2?.037:mode===1?.42:1).multiplyScalar(shade)
  }
  const direction=new T.Vector3(...p.sun)
  if(wet)direction.y*=.66
  direction.normalize()
  return {
    dark,
    direction,
    zenith:color(p.top,0x485077,0x091934,1),
    horizon:color(p.edge,0xef8c76,0x336aa3,1.23),
    fog:color(p.mist,0x946a79,0x27477b,.92),
    glow:color(p.glow,0xff8631,0x8fcfff,mode===2?2.7:1.15),
    density:p.density*(wet?1.38:1),
    sun:new T.Color(p.glow).lerp(new T.Color(0xb4deff),dark*.95),
    intensity:(mode===2?.91:wet?1.69:3.13)*(alien?.94:1),
    ambient:new T.Color(p.ambient).lerp(new T.Color(0x739dcc),dark*.82),
    ground:new T.Color(p.ground).lerp(new T.Color(0x43384a),dark*.91),
    fill:mode===2?.86:wet?1.29:1.64,
  }
}
