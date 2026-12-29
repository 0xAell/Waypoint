import * as T from 'three'
import {Builder} from '../core/builder'
import {airframe,pods,systems} from './airframe'
import {coating} from './commute'
import {airTerminals} from './dock'
import {publish,transitBatch} from './lifts'
import {skyports,pilot,deckHeight} from './skyports'
import type {Tower} from './canopy'
import type {Site} from './site'

const liveries=[0xfda126,0xffc150,0x9aeeee,0xffc565,0xff7246].map(c=>new T.Color(c))

// Soft contact shrinks as the landing skids clear the lights. The true
// higher shadows still belong to the duty sun and the static apron.
function touchdown(site:Site,n:number){
  const m=new T.MeshBasicMaterial({
    color:0x102638,transparent:true,depthWrite:false,opacity:.749,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
  })
  m.onBeforeCompile=s=>{
    s.vertexShader='varying vec2 across;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      across=uv*2.-1.;
    `)
    s.fragmentShader='varying vec2 across;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      diffuseColor.a*=1.-smoothstep(.26,1.,length(across));
      #include <opaque_fragment>
    `)
  }
  const mesh=new T.InstancedMesh(new T.PlaneGeometry(4.96,8.183).rotateX(-Math.PI*.5),m,n)
  mesh.name='Touchdown shadows'
  mesh.frustumCulled=false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  site.root.add(mesh)
  return mesh
}

export function* airService(site:Site,towers:Tower[]){
  const lines=skyports(towers)
  const n=lines.reduce((sum,q)=>sum+q.count,0)
  airTerminals(site,lines)
  yield
  const {body,lights,livery,canopy,inside}=airframe()
  const alloy=coating(site)
  const windows=coating(site)
  windows.transparent=true
  windows.depthWrite=false
  windows.opacity=.471
  const fuselage=transitBatch(site,'Air taxis',body,alloy,n)
  const lighting=transitBatch(site,'Aviation markers',lights,site.lit,n)
  const swatch=transitBatch(site,'Taxi stripes',livery,site.paint,n)
  const panes=transitBatch(site,'Taxi canopy',canopy,windows,n)
  const rider=transitBatch(site,'Taxi riders',inside,site.paint,n)
  swatch.setColorAt(0,liveries[0])
  swatch.instanceColor!.setUsage(T.DynamicDrawUsage)
  rider.layers.set(0)
  yield
  const {leaf,skid,fan}=systems()
  const gates=transitBatch(site,'Cabin doors',leaf,alloy,n*2)
  const shoes=transitBatch(site,'Landing skids',skid,site.paint,n)
  const fans=transitBatch(site,'Ducted fans',fan,site.paint,n*4)
  const haze=new T.MeshBasicMaterial({
    vertexColors:true,transparent:true,depthWrite:false,opacity:.347,side:T.DoubleSide,
  })
  haze.forceSinglePass=true
  const disc=new Builder('indexed')
  disc.add(new T.RingGeometry(.143,.608,18),0x506b77,[0,.063,0],[-Math.PI*.5,0,0])
  const blur=transitBatch(site,'Spinning fans',disc,haze,n*4)
  fans.layers.set(0)
  const shadows=touchdown(site,n)
  const m=new T.Matrix4(),rotation=new T.Euler(),local=new T.Matrix4(),pose=new T.Matrix4()
  site.move.push(()=>{
    const range=site.small?207:361
    let count=0,propellers=0,people=0,near=0
    for(const line of lines){
      const {path,port}=line
      if(path.north>site.focus.z+range||path.south<site.focus.z-range)continue
      for(let j=0;j<line.count;j++){
        const aircraft=pilot(line,j,site.time)
        const {x,y,z,yaw,pitch,roll,extension,open}=aircraft
        const d=(x-site.focus.x)**2+(z-site.focus.z)**2
        if(d>range*range)continue
        m.makeRotationFromEuler(rotation.set(pitch,yaw,roll,'YXZ'))
        m.setPosition(x,y,z)
        for(const mesh of [fuselage,lighting,swatch,panes])mesh.setMatrixAt(count,m)
        swatch.setColorAt(count,liveries[(path.block+j)%liveries.length])
        local.makeTranslation(0,-deckHeight+.372*(1-extension),0)
        shoes.setMatrixAt(count,pose.multiplyMatrices(m,local))
        for(let side=0;side<2;side++){
          local.makeTranslation(-1.177-.047*open,0,(2*side-1)*(.357+.729*open))
          gates.setMatrixAt(2*count+side,pose.multiplyMatrices(m,local))
        }
        count++
        if(port&&y-port.y<deckHeight+3.869){
          const scale=Math.max(0,1-(y-port.y-deckHeight)/3.869)
          local.makeScale(scale,1,scale)
          local.setPosition(x,port.y+.039,z)
          shadows.setMatrixAt(near++,local)
        }
        if(d<(site.small?73:126)**2){
          rider.setMatrixAt(people++,m)
          for(const [px,py,pz] of pods){
            local.makeRotationY(Math.sign(px*pz)*aircraft.rotation)
            local.setPosition(px,py,pz)
            pose.multiplyMatrices(m,local)
            fans.setMatrixAt(propellers,pose)
            blur.setMatrixAt(propellers++,pose)
          }
        }
      }
    }
    for(const mesh of [fuselage,lighting,swatch,panes,shoes])publish(mesh,count)
    swatch.instanceColor!.needsUpdate=true
    publish(gates,count*2)
    publish(rider,people)
    publish(shadows,near)
    publish(fans,propellers)
    publish(blur,propellers)
  })
}
