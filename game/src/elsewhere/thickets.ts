import * as T from 'three'
import {canvasTexture} from '../core/builder'
import {Rng} from '../core/math'
import {scatter,type Pin} from './props'
import type {Site} from './site'

/** Two families of planting. Build the leaves around arching canes and
 * paint a small spikelet on the end of each pale stem of grass. */
function sprays(){
  const rng=new Rng(520181)
  const gray=(k:number)=>'rgb('+k+','+k+','+k+')'
  return canvasTexture(768,316,(g,w,h)=>{
    g.lineCap='round'
    for(const grass of [false,true]){
      g.save()
      g.translate(grass?w*.75:w*.25,h)
      g.beginPath()
      g.rect(-186,-h,372,h)
      g.clip()
      for(let i=0;i<(grass?261:89);i++){
        const x=rng.range(-.96,.96)
        const span=grass?.63:.21
        const root=177*x*span
        const tip=169*x+rng.range(-16,16)
        const height=(1-.66*x*x)*rng.range(127,286)
        const bend=tip+rng.range(-33,33)
        const shade=rng.range(66,172)+height*.27
        const bright=grass&&i%6===3
        g.lineWidth=grass?rng.range(1.9,5.3):rng.range(3,5)
        g.strokeStyle=gray(grass?shade:68)
        g.beginPath()
        g.moveTo(root,0)
        g.quadraticCurveTo(root,-.51*height,tip,-height)
        g.stroke()
        if(grass&&!bright)continue
        const count=grass?5:14
        for(let j=0;j<count;j++){
          const pct=grass?.87+.03*j:.17+.063*j
          const u=grass?tip:bend
          const side=j%2?1:-1
          const cx=root+(u-root)*pct*pct
          const cy=-height*pct
          const angle=grass?x*1.19:x+.823*side+rng.range(-.43,.52)
          g.fillStyle=gray(grass?250:shade*(pct*.43+rng.range(.46,.84)))
          const r=grass?3.4:rng.range(5,10)
          g.beginPath()
          g.ellipse(cx+side*r*.46,cy,r,r*1.87,angle,0,Math.PI*2)
          g.fill()
        }
      }
      g.restore()
    }
  })
}

function shoots(grass:boolean){
  const p:number[]=[],n:number[]=[],uv:number[]=[],idx:number[]=[]
  const count=grass?3:5
  for(let i=0;i<count;i++){
    const a=i*Math.PI/count,t=p.length/3
    const h=.84+.171*Math.cos(i*4.231)
    const lean=grass?.26:.43
    for(const side of [-1,1])for(const y of [0,1]){
      const x=Math.sin(a)*side,z=Math.cos(a)*side
      const tilt=y*lean*(i%2?1:-1)
      p.push(x+tilt*Math.cos(a),y*h,z-tilt*Math.sin(a))
      n.push(.48*x,.88,.48*z)
      uv.push((grass?.75:.25)+.247*side,y)
    }
    idx.push(t,t+1,t+2,t+1,t+3,t+2)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setAttribute('normal',new T.Float32BufferAttribute(n,3))
  g.setIndex(idx)
  return g
}

export function thickets(site:Site,{bushes,sedges}:{bushes:Pin[];sedges:Pin[]}){
  const map=site.texture(sprays())
  const mat=site.material(new T.MeshLambertMaterial({map,side:T.DoubleSide,alphaTest:.27}))
  mat.onBeforeCompile=s=>{
    Object.assign(s.uniforms,site.u)
    s.vertexShader='uniform float seconds,storm;\n'+s.vertexShader.replace('#include <begin_vertex>',/*glsl*/`
      #include <begin_vertex>
      vec2 root=instanceMatrix[3].xz;
      float gust=sin(seconds*1.61+.34*root.x-.42*root.y)+.43*sin(seconds*2.61+root.y);
      float bend=position.y*position.y*(gust+.21*sin(4.*seconds+position.z*2.91))*(1.+.51*storm);
      vec2 axis=normalize(instanceMatrix[0].xz);
      transformed.xz+=vec2(axis.x,-axis.y)*bend*(uv.x>.5?.11:.064);
      vColor.rgb*=.51+.63*position.y;
    `)
    s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\nnormal*=faceDirection;')
  }
  scatter(site,'Autumn thickets',shoots(false),mat,bushes,{far:161,mirror:true})
  scatter(site,'Roadside sedges',shoots(true),mat,sedges,{far:81})
}
