import * as T from 'three'
import {Builder} from '../core/builder'
import {Rng} from '../core/math'
import {brass,floor,porcelain,silver} from './atrium'
import {havens} from './watershed'
import {pin,rod,scatter,type Pin,type V} from './props'
import {lip,waterfall} from './waterfall'
import type {Site} from './site'

const rays=7
const turn=Math.PI*2/rays

function petal(j:number,r:number,q:number):V{
  const angle=turn*(j+q*.498)+r*.26
  const radius=.15+r*.83-(r**2)*.117*q*q
  const y=.782+.181*r**1.71+.046*Math.sin(j*2.34+.16)*r-.059*r*q*q
  return [Math.cos(angle)*radius,y,Math.sin(angle)*radius]
}

function crown(){
  const positions:number[]=[],coords:number[]=[],index:number[]=[]
  for(let j=0;j<rays;j++){
    for(let k=0;k<=9;k++)for(let m=0;m<=8;m++){
      const i=positions.length/3
      positions.push(...petal(j,k/9,m/4-1))
      coords.push(m/8,k/9)
      if(k<9&&m<8)index.push(i,i+1,i+9,i+9,i+1,i+10)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(coords,2))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

function panels(site:Site){
  const m=new T.MeshLambertMaterial({side:T.DoubleSide})
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,site.u)
    s.vertexShader='varying vec2 leaf;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      leaf=uv;
    `)
    s.fragmentShader='uniform float dark; varying vec2 leaf;\n'+s.fragmentShader
      .replace('#include <color_fragment>',/*glsl*/`
        vec2 cell=leaf*vec2(14.,17.);
        vec2 edge=abs(fract(cell)-.5);
        vec2 aa=clamp(fwidth(cell),.014,.51);
        vec2 gap=1.-smoothstep(vec2(.47)-aa,vec2(.47)+aa,edge);
        float bar=smoothstep(.437,.478,abs(leaf.x-.5));
        float arch=1.-smoothstep(.008,.021,abs(leaf.x-.5));
        float tip=smoothstep(.933,.969,leaf.y);
        float flange=max(max(arch,tip),bar);
        vec3 sky=mix(vec3(.041,.197,.287),vec3(.154,.463,.558),leaf.y);
        float cellFace=gap.x*gap.y;
        vec3 plate=mix(vec3(.592,.642,.618),sky,cellFace);
        diffuseColor.rgb=mix(plate,vec3(.778,.784,.743),flange);
        totalEmissiveRadiance+=vec3(.429,.966,1.)*(.49+dark*.94)*(bar+tip*.66);
      `)
  }
  return m
}

function column(){
  const b=new Builder('indexed'),lights=new Builder('indexed')
  b.lathe([[.173,-.146],[.173,.037],[.094,.089],[.067,.296],[.119,.452],[.241,.536],[.508,.591],[.572,.61],
    [.572,.625],[.069,.627],[.091,.698],[.312,.784],[.353,.798],[.071,.807],[.061,.934],[0,.948]],
    porcelain,undefined,undefined,20)
  b.cyl(.159,.177,.056,floor,[0,.038,0],undefined,20)
  b.cyl(.156,.112,.068,silver,[0,.125,0],undefined,16)
  b.cyl(.581,.571,.009,brass,[0,.607,0],undefined,28)
  b.cyl(.575,.613,.021,floor,[0,.621,0],undefined,28)
  b.cyl(.444,.461,.026,0x527842,[0,.636,0],undefined,25)
  b.cyl(.329,.342,.037,0x497656,[0,.811,0],undefined,18)
  b.cyl(.074,.061,.067,0x326e84,[0,.842,0],undefined,14)
  b.cyl(.047,.043,.086,brass,[0,.942,0],undefined,12)
  lights.cyl(.581,.591,.009,0x98ffec,[0,lip+.002,0],undefined,28,2.1)
  lights.cyl(.171,.176,.012,0x48cdf3,[0,.063,0],undefined,16,2.18)
  lights.cyl(.081,.073,.021,0x8bd2ff,[0,.872,0],undefined,12,3.2)
  lights.ball(.021,0xffac62,[0,.986,0],1,8,4.17)
  for(let j=0;j<rays;j++){
    const angle=turn*j
    const radial=(d:number,y:number):V=>[Math.cos(angle)*d,y,Math.sin(angle)*d]
    rod(b,radial(.124,.024),radial(.101,.353),.021,silver,5)
    rod(b,radial(.107,.275),radial(.379,.599),.017,brass,5)
    rod(b,radial(.363,.621),radial(.191,.786),.011,silver,5)
    rod(b,radial(.051,.644),radial(.381,.796),.019,porcelain,6)
    rod(b,radial(.091,.689),petal(j,.72,0),.016,porcelain,5)
    rod(b,radial(.094,.739),petal(j,.87,.93),.009,brass,5)
    for(let i=0;i<3;i++)rod(b,petal(j,i/3,0),petal(j,(i+1)/3,0),.012,silver,6)
    const start=radial(.075,.982)
    rod(b,start,petal(j,.94,0),.004,0x96c4bf,4)
    lights.ball(.017,0xaaffff,petal(j,1,0),1,6,2.21)
  }
  return {b,lights}
}

export function orchards(site:Site,plants:Pin[]){
  const squares:Pin[]=[],positions=havens()
  const rng=new Rng(618)
  for(const {x,y,z,r,h,yaw} of positions){
    squares.push(pin(x,y,z,yaw,[r,h,r]))
    for(let i=0;i<11;i++){
      const angle=i*Math.PI*2/11+rng.range(-.19,.19)
      const run=rng.range(.28,.42)*r
      const trunk=rng.range(.36,.68)*r/20
      plants.push(pin(x+Math.cos(angle)*run,y+.643*h,z+Math.sin(angle)*run,angle,trunk))
    }
  }
  const {b,lights}=column()
  scatter(site,'Water collectors',b,site.paint,squares,{far:678,mirror:true})
  scatter(site,'Orchard petals',crown(),panels(site),squares,{far:684,mirror:true})
  scatter(site,'Orchard lights',lights,site.lit,squares,{far:481,mirror:true})
  waterfall(site,squares)
}
