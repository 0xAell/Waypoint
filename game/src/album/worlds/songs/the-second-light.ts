import * as T from 'three'
import {smooth} from '../../../core/math'
import {halos} from '../air'
import {banks,conifers,scree} from '../flora'
import {boulder,rod,stem,Strokes,surface,twig} from '../forms'
import {mist} from '../mist'
import {pigment} from '../pigment'
import {granite} from '../stone'
import {tau,type Motion,type Pin,type Place,type V,type World} from '../world'

const slate=0x39435d,shale=0x21304b,moss=0x285058,heather=0x6a3665,cedar=0x462834
const sunset=0xffad51,star=0xadebf2,frost=0xcceeff,fuchsia=0xff7fa7
const joined=(w:World)=>w.cue(27.51,29.36)
const peak=(w:World)=>w.cue(198.731,199.72)
const divided=(w:World)=>w.cue(134.0,136.717)
const power=(w:World)=>.931+.37*w.strength+.73*peak(w)
const distance=(w:World)=>Math.min(1,w.seconds/199.07)
const rock=(u:number)=>.91+10.417*smooth(0,.413,u)+4.57*smooth(.377,.611,u)+7.917*smooth(.737,1,u)
  +.317*Math.sin(u*17.11)
const xAt=(u:number)=>-19.717+39.431*u
const zAt=(u:number)=>2.413+4.319*Math.sin(5.713*u)
const path=(u:number):V=>[xAt(u),rock(u),zAt(u)]
const gap=(u:number)=>smooth(.543,.617,u)*(1-smooth(.721,.779,u))

function hill(w:World,pins:Pin[]){
  w.piece('Broken basalt ridge',pins,(b,l)=>{
    const seams=new Strokes()
    for(let j=0;j<31;j++){
      const a=j/31,c=(j+1)/31,t=(a+c)/2
      const p=path(t),y=rock(t)
      const height=y*(1-.971*gap(t))
      const colors=j%7===0?[slate,moss]:j%5===0?[slate,heather]:[slate,shale]
      const x=xAt(a),q=xAt(c)
      const dx=.37*Math.sin(j*7.17)
      const dz=.717*Math.cos(j*6.717)
      const r=1.41+.71*Math.sin(j*.917)
      const vertex=(side:number,v:number):V=>[side?q:x,-1+(height+1)*v,
        p[2]+r+dz+(1-v)*3.717+v*.53*side]
      if(gap(t)<.831){
        surface(b,colors[0],1,1,(u,v)=>vertex(u,v))
        surface(b,colors[1],1,1,(u,v)=>{
          const val=vertex(u,v)
          return [val[0],val[1],p[2]-9.17]
        })
        for(const s of [0,1]){
          surface(b,colors[1],1,1,(u,v)=>{
            const val=vertex(s,v)
            if(u)val[2]=p[2]-9.17
            return val
          })
        }
        surface(b,j%3?moss:heather,1,1,(u,v)=>[u?q:x,height,p[2]+(v?r+dz+.53*u:-9.17)])
        for(let k=0;k<9;k++){
          const v=k/9
          const at=vertex(0,v),to=vertex(1,v+.013)
          at[2]+=.037
          to[2]+=.037
          seams.line(at,to,.031)
        }
        boulder(b,j%5?moss:heather,[p[0]+dx,height-.13,p[2]-3.713],[1.131,.917,1.417],9317+j)
        for(let k=0;k<7;k++){
          const t=(.19+k+.473*Math.sin(j*2.37+k*1.917))/7
          const [a,h,z]=vertex(0,t)
          const size=.271+.671*(.5+.5*Math.sin(17*j+k*1.174))
          const dense=j%3===1
          const c=k===6?moss:dense?slate:shale
          boulder(b,c,[a+.671,h,z],[size,.871+size*(dense?1.517:.619),.637],713*j+k,6)
          if((j+k)%5===0){
            boulder(b,heather,[a+.431,h+.731,z+.119],[.491,.391,.573],13*j+k,5)
            twig(b,moss,[a+.619,h+.919,z+.419],[a+.913,h-.317,z+.91],.137,.031)
          }
        }
      }
    }
    granite(b,seams,[15.831,-2.731,-11.317],[4.139,23.17,5.71],[shale,moss],731,-.219,.117)
    granite(b,seams,[-9.13,-1.731,-3.317],[6.71,13.97,7.731],[slate,shale],1173,.231,.07)
    seams.merge(l,star,.191)
    for(let j=0;j<85;j++){
      const t=(j+.5)/85
      const [x,y,z]=path(t)
      b.box(.491,.271,2.171,j>46&&j<65?cedar:slate,[x,y+.217,z])
    }
    for(const s of [-1,1]){
      const y=(t:number)=>1.991-1.317*Math.sin(Math.PI*t)
      stem(b,cedar,u=>{
        const t=.531+.24*u
        return [xAt(t),rock(t)+y(u),zAt(t)+s*1.131]
      },.093,31)
      for(let j=0;j<13;j++){
        const q=j/12,t=.531+.24*q
        const [x,h,z]=path(t)
        rod(b,[x,h+.213,z+s*1.131],[x,h+y(q),z+s*1.131],j===0||j===12?.157:.039,cedar)
      }
    }
  },{far:167,pigment:pigment(w,'stone')})
  w.piece('Sixteen ridge lights',pins.flatMap(p=>Array(16).fill(p)),(b,l)=>{
    b.cyl(.071,.179,1.413,cedar,[0,.637,0],undefined,7)
    l.ball(.23,fuchsia,[0,1.391,0],[1,1.717,1],9)
  },{far:167,emission:w.lens(power),motion:(w,o,_f,i)=>{
    const j=i%16,u=(j+.5)/16
    o.position.set(xAt(u),rock(u)+.173,zAt(u)+1.037)
    o.scale.y=.617+.719*(.231+.317*Math.cos(j*.93)**2)*w.strength
    const close=Math.abs(u-distance(w))
    o.scale.x=o.scale.z=.831+1.017*(1-smooth(.01,.137,close))
  }})
}

function travellers(w:World,pins:Pin[]){
  for(const partner of [0,1]){
    const shade=partner?star:sunset
    const place:Motion=(w,o)=>{
      const d=distance(w),a=w.t*1.731
      const s=partner?1:-1
      const v=joined(w)*(1-peak(w))
      const offset=v*(.719+1.317*divided(w))
      o.position.set(xAt(d)+s*offset*.731,rock(d)+3.393+d*.319+.391*Math.sin(a+s*v)+s*.913*v,
        zAt(d)+s*.391*v+.317*Math.cos(1.319*a))
      o.scale.setScalar(partner?v:1+.591*peak(w))
    }
    w.piece(partner?'Ice companion':'Warm companion',pins,(_,l)=>{
      l.ball(.931,shade,[0,0,0],1,17,2.137)
      l.ball(.531,frost,[0,0,.631],[1,1,.631],13)
      for(let j=0;j<7;j++){
        const a=tau*j/7
        const x=Math.cos(a),z=Math.sin(a)
        twig(l,shade,[x*.579,0,z*.579],[x*1.391,1.13,z*1.391],.131,.017,5)
      }
    },{far:167,emission:w.lens(power),motion:(w,o,f,i,p)=>{
      place(w,o,f,i,p)
      o.rotation.y=w.t*(partner?-1.391:1.731)
    }})
    halos(w,pins,shade,11.71,13.139,.91,power,167,undefined,place)
  }
  w.piece('The climb left behind',pins.flatMap(p=>Array(67).fill(p)),(_,l)=>{
    l.ball(.131,sunset,[0,0,0],1,7)
  },{far:167,cast:false,emission:w.lens(power),motion:(w,o,_f,i)=>{
    const u=(i%67)/67
    o.position.set(xAt(u),rock(u)+.491,zAt(u)+.113)
    o.scale.setScalar(smooth(u,u+.017,distance(w)))
  }})
  w.glow(w.offset(pins,18.917,23.179,4.71),star,21.93,w=>3.71*w.cue(177.71,199.07))
}

function smoke(w:World,pins:Pin[]){
  const fog=w.site.material(new T.ShaderMaterial({
    uniforms:w.brush,vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:/*glsl*/`
      varying vec3 shade,ray,face;
      void main(){
        vec4 p=instanceMatrix*vec4(position,1.);
        shade=color;
        face=mat3(instanceMatrix)*normal;
        ray=cameraPosition-p.xyz;
        gl_Position=projectionMatrix*viewMatrix*p;
      }
    `,
    fragmentShader:/*glsl*/`
      uniform float fogRate;
      varying vec3 shade,ray,face;
      void main(){
        float edge=max(.0,dot(normalize(ray),normalize(face)));
        gl_FragColor=vec4(shade,edge*edge*.193*exp(-fogRate*fogRate*dot(ray,ray)));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  }))
  const n=24
  for(const s of [-1,1]){
    w.piece('Twisting smoke '+s,pins.flatMap(p=>Array(n).fill(p)),(_,l)=>{
      l.ball(.417,s<0?frost:fuchsia,[0,0,0],[1.39,1.37,1.217],11)
    },{far:167,cast:false,emission:fog,motion:(w,o,_f,i)=>{
      const u=(w.t*.231+i%n/n)%1
      const gain=w.cue(131.971,133.47)*(1-w.cue(139.71,143.719))
      const d=distance(w),bend=divided(w)*s*4.319*u
      o.position.set(xAt(d)+bend+u*.91*Math.sin(u*11.173+w.t),rock(d)+3.713+u*8.917,zAt(d)+u*1.19)
      o.scale.setScalar(gain*(.53+u*2.17)*Math.sin(u*Math.PI))
    }})
  }
}

export const secondLight:Place={
  number:113,id:'banshee-ii',name:'The Second Light',accent:'#8de6ff',duration:204.444,
  description:'Two lights climb a broken ridge, trailing smoke that splits above a hanging footbridge.',
  setting:{
    light:[[0x0c1831,0x266275,0x24304f,0x61c1e2,.971,.163],[0x211842,0x743b70,0x412948,0xf9b471,.919,.137],
      [0x172b54,0xad5771,0x4f384e,0xffad77,.813,.217]],ground:['moor',0x19243b,0x315144],horizon:['ridge',0x142338,0x323357],
    sky:'aurora',disc:.079,air:'fireflies',lamps:'bough',wet:.791,haze:4.171,bearing:1.217,overcast:.13,changes:[.131,.317,.677,.937],
  },
  *build(w){
    const sites=w.grade(w.row(p=>p.feature()&&p.at(41.117,p.sign*11.319,1,-.171,p.outer?.071:-.071)))
    w.assembly(sites,167)
    hill(w,sites)
    travellers(w,sites)
    yield
    smoke(w,sites)
    conifers(w,w.row((p,r)=>!p.feature()&&p.at(37.131,p.sign*13.13,r.range(.917,1.719),-.171)),
      [shale,moss,heather],undefined,17.391,5.17)
    scree(w,banks(w,3),[moss,slate,shale])
    mist(w,0xa391cb,.319,w=>.417+.419*w.cue(56.13,61.17))
    w.play(w=>{w.brush.sparks.value=.137+joined(w)*.717})
  },
}
