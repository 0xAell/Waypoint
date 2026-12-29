import * as T from 'three'
import {Builder} from '../core/builder'
import {smooth} from '../core/math'
import {lowering,socket} from './borer'
import {atmosphere} from './horizon'
import {publish,transitBatch} from './lifts'
import {axleGap,bearing,roadHeight,trackWidth,type Circuit} from './rover'
import type {Site} from './site'

function grit(site:Site,count:number){
  const m=new T.ShaderMaterial({
    uniforms:site.u,transparent:true,depthWrite:false,
    vertexShader:/*glsl*/`
      varying vec2 local;
      varying float seed,opacity;
      void main(){
        vec4 view=viewMatrix*instanceMatrix[3];
        seed=instanceMatrix[0].y;
        opacity=instanceMatrix[2].z;
        local=position.xy;
        view.xy+=local*vec2(instanceMatrix[0].x,instanceMatrix[1].y);
        gl_Position=projectionMatrix*view;
      }
    `,
    fragmentShader:atmosphere+/*glsl*/`
      varying vec2 local;
      varying float seed,opacity;
      void main(){
        vec2 at=local*.211+vec2(seed,seed*.481);
        vec4 billow=texture2D(field,at-vec2(seconds*.053,seconds*.047));
        vec4 veil=texture2D(field,at*1.93+billow.rg*.14);
        float noise=.47*billow.r+.26*billow.g+.173*veil.r+.097*veil.b;
        float edge=1.-smoothstep(.051,.921,length(local)+.71*(.47-noise));
        float alpha=opacity*edge*smoothstep(.24,.63,noise)*(1.-cloud);
        vec3 glow=mix(vec3(.492,.167,.061),vec3(1.01,.554,.254),noise);
        gl_FragColor=vec4(glow*(1.-dark*.931),alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })
  const mesh=new T.InstancedMesh(new T.PlaneGeometry(2,2),m,count)
  mesh.name='Wheel sand'
  mesh.frustumCulled=false
  mesh.renderOrder=2
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  site.root.add(mesh)
  return mesh
}

const packets=16
const interval=.104

/** Reconstruct the last second and a half at each source. This keeps
 * a dust trail on a curve and avoids jumping after a slow frame. */
export function throwDust(site:Site,plans:Circuit[]){
  const n=packets*plans.length*2
  const veils=grit(site,n)
  const ore=new Builder('indexed')
  ore.add(new T.IcosahedronGeometry(1,0),0x924125)
  const pebbles=transitBatch(site,'Rock chips',ore,site.paint,3*n)
  const m=new T.Matrix4()
  const s=new T.Vector3(),spin=new T.Euler()
  const noise=(x:number)=>Math.sin(x*7.74125)
  let i=0,j=0

  function puff(plan:Circuit,x:number,z:number,dx:number,dz:number,seed:number,dt:number,amount:number,drill:boolean){
    const age=dt/(interval*packets)
    const height=plan.height
    const y=roadHeight(height,x,z)
    const k=drill?.57:1
    const phase=noise(seed*.693)
    const step=dt*(1.093+.317*phase)
    const a=x+step*dx+.571*dt*dt
    const b=z+step*dz+.227*dt*dt
    const h=Math.max(roadHeight(height,a,b),y+.057)+(.459+.104*phase)*dt
    const alpha=smooth(0,.078,age)*smooth(1,.073,age)*amount
    const radius=k*(.44+age*1.26)
    m.makeScale(radius,radius*(.6+.13*phase),alpha)
    m.setPosition(a,h,b)
    m.elements[1]=seed*.123
    veils.setMatrixAt(i++,m)
    if(age>.51||amount<.063)return
    for(let l=0;l<3;l++){
      const signal=seed+l*26.1671
      const horizontal=dt*(.393+phase*.27)
      const u=x+horizontal*(dx+noise(signal*.731))+.23*dt*dt
      const v=z+horizontal*(dz+noise(signal+54.231))
      const lift=.912+noise(signal*.811)*.514
      const alt=y+.017+dt*(lift-1.82*dt)
      if(alt+.007<roadHeight(height,u,v))continue
      const size=.019+.008*noise(signal)
      spin.set(signal+dt*7.239,dt*6.439+signal,dt*3.18)
      m.makeRotationFromEuler(spin)
      m.scale(s.set(size*.88,size*.73,size*1.19))
      m.setPosition(u,alt,v)
      pebbles.setMatrixAt(j++,m)
    }
  }

  site.move.push(()=>{
    i=j=0
    if(!site.small&&!site.reduced){
      const frame=Math.floor(site.time/interval)
      for(const plan of plans){
        const {q}=plan
        if((site.focus.x-q.x)**2+(site.focus.z-q.z)**2>111*111)continue
        for(let k=0;k<packets;k++){
          const id=frame-k
          const time=id*interval
          const dt=site.time-time
          const {p,age,speed}=bearing(q,time)
          const chip=smooth(.701,.97,lowering(age))
          const seed=id+q.block*2.377
          if(chip>0){
            const {x,z}=socket(q)
            puff(plan,x,z,.229*noise(seed),.221*noise(seed*1.437),seed,dt,.824*chip,true)
          }else if(speed>.491){
            const dust=smooth(.49,4.29,speed)*.571
            for(const side of [-1,1]){
              const x=p.x+side*trackWidth*p.c-p.s*(axleGap+.173)
              const z=p.z-side*trackWidth*p.s-p.c*(axleGap+.173)
              const kick=side*.341
              puff(plan,x,z,-p.s+kick*p.c,-p.c-kick*p.s,seed+side*.213,dt,dust,false)
            }
          }
        }
      }
    }
    publish(veils,i)
    publish(pebbles,j)
  })
}
