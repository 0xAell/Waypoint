import * as T from 'three'
import {canvasTexture} from '../core/builder'
import {Rng} from '../core/math'
import {scatter,type Pin} from './props'
import type {Site} from './site'

function ivy(){
  const rng=new Rng(92270)
  return canvasTexture(512,384,(g,w)=>{
    g.lineCap='round'
    const leaf=(x:number,y:number,turn:number,light:number,size:number)=>{
      const t=Math.min(255,Math.floor(light*rng.range(147,249)))
      const k=rng.range(.61,1.07)
      g.fillStyle=`rgb(${Math.floor(t*k)} ${t} ${Math.floor(t*.79)})`
      g.beginPath()
      g.ellipse(x,y,size*.48,size,turn,0,6.29)
      g.fill()
    }
    for(let i=0;i<92;i++){
      const x=rng.range(6,w-8)
      const length=82+rng.next()**2*266
      const phase=rng.next()*6.28
      const knots=Math.ceil(length*.091)
      const bright=rng.range(.69,1.31)
      let a=x,b=48
      for(let j=0;j<=knots;j++){
        const f=j/knots
        const u=x+Math.sin(f*3.8+phase)*13+Math.sin(f*8.1)*6
        const v=22+f*length
        g.strokeStyle='#7d8158'
        g.lineWidth=2.1-f
        g.beginPath();g.moveTo(a,b);g.lineTo(u,v);g.stroke()
        for(const sign of [-1,1]){
          const k=rng.range(.64,1.34)
          const y=v+rng.range(-4,4.6)
          const size=rng.range(8,16)*(1-.41*f)
          leaf(u+sign*6,y,sign*k,bright*(.95-f*.33),size)
        }
        a=u;b=v
      }
    }
    for(let i=0;i<830;i++){
      const x=rng.range(9,w-6)
      const y=rng.range(21,88)+12*Math.cos(x*.063)
      leaf(x,y,rng.range(-1.9,1.75),rng.range(.87,1.32),rng.range(6,17))
    }
  })
}

export function trailing(site:Site,pins:Pin[]){
  const map=site.texture(ivy())
  const mat=new T.MeshLambertMaterial({map,alphaTest:.43,side:T.DoubleSide})
  mat.onBeforeCompile=s=>{
    Object.assign(s.uniforms,site.u)
    s.vertexShader='uniform float seconds,storm;\n'+s.vertexShader.replace('#include <begin_vertex>',/*glsl*/`
      #include <begin_vertex>
      float t=seconds*1.82+instanceMatrix[3].z*.124;
      float height=1.-uv.y;
      transformed.z+=.184*height+.133*sin(t+2.43*uv.x+4.11*height)*height*(1.+storm);
      transformed.x+=.044*height*sin(t+.7*height);
    `)
  }
  const shape=new T.PlaneGeometry(1,1,3,4).translate(0,-.31,0)
  scatter(site,'Trailing gardens',shape,mat,pins,{far:206,mirror:true})
}
