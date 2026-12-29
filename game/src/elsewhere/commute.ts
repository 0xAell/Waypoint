import * as T from 'three'
import {canvasTexture} from '../core/builder'
import {Rng} from '../core/math'
import {panes} from './courier'
import {panoramaHeader} from './curtain'
import {reflect} from './film'
import {fleet} from './guideway'
import {publish} from './lifts'
import type {Pen} from './lettering'
import {figure,graphite,oval} from './profile'
import type {Site} from './site'

function windowSeat(g:Pen,i:number){
  const rng=new Rng(78831+i*431)
  const sky=g.createLinearGradient(0,0,0,128)
  sky.addColorStop(0,'#496475');sky.addColorStop(.28,'#f5dab4')
  sky.addColorStop(.37,'#d5e7dc');sky.addColorStop(.81,'#75abc4')
  sky.addColorStop(1,'#346275')
  g.fillStyle=sky;g.fillRect(0,0,168,128)
  g.fillStyle='#bbe8ee';g.fillRect(0,12,168,5)
  g.fillStyle='#434655';g.fillRect(0,43,168,4)
  g.fillRect(0,102,168,5)
  for(const x of [0,78,162])g.fillRect(x,43,6,64)
  g.fillStyle='#fff6e0';g.fillRect(7,23,154,7)
  for(let j=0;j<4;j++){
    const x=16+j*45
    g.fillStyle='#254357';g.fillRect(x-1,30,3,13)
    oval(g,x,46,6,5.4,graphite)
    oval(g,x,46,4,3.8,'#c5d1bc')
    oval(g,x,127,24,17,'#20606c')
  }
  // Passengers across the aisle, then the row close to the glass.
  g.save()
  g.globalAlpha=.69;g.scale(.74,.74)
  if(i%4)figure(g,rng,rng.range(42,202),rng.range(78,127))
  g.restore()
  if(i%8!==2)figure(g,rng,rng.range(22,60),rng.range(48,95))
  if(i%3!==1)figure(g,rng,rng.range(103,146),rng.range(52,92))
  const filter=g.createLinearGradient(0,0,25,127)
  filter.addColorStop(0,'#1b415b40')
  filter.addColorStop(.53,'#31536f0f')
  filter.addColorStop(1,'#14304177')
  g.fillStyle=filter;g.fillRect(0,0,168,128)
}

function passengers(site:Site){
  const map=site.texture(canvasTexture(840,640,g=>{
    for(let i=0;i<25;i++){
      g.save()
      g.translate(i%5*168,Math.floor(i/5)*128)
      g.beginPath();g.rect(0,0,168,128);g.clip()
      windowSeat(g,i)
      g.restore()
    }
  }))
  map.anisotropy=4
  const m=site.material(new T.MeshBasicMaterial({map}))
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,site.u)
    const vary='varying vec2 glazing; varying vec3 facadeP,facadeN;\n'
    s.vertexShader=vary+s.vertexShader.replace('#include <uv_vertex>',/*glsl*/`
      #include <uv_vertex>
      float tile=instanceColor.x;
      vec2 cell=vec2(mod(tile,5.),4.-floor(tile*.2));
      glazing=uv;
      vMapUv=(cell+.017+.966*uv)*.2;
      facadeP=(instanceMatrix*vec4(position,1.)).xyz;
      facadeN=normalize(instanceMatrix[2].xyz);
    `)
    s.fragmentShader=panoramaHeader+'varying vec2 glazing;\n'+s.fragmentShader
      .replace('#include <map_fragment>',/*glsl*/`
        vec3 eye=normalize(cameraPosition-facadeP);
        vec3 axis=normalize(facadeN);
        vec3 across=vec3(axis.z,0.,-axis.x);
        float face=max(.063,dot(eye,axis));
        vec2 ray=vec2(dot(across,eye),eye.y)/face;
        vec2 target=glazing-ray*vec2(.091,.131);
        vec2 seat=clamp(target,0.,1.);
        vec2 q=vMapUv+(seat-glazing)*.1932;
        vec4 picture=textureGrad(map,q,dFdx(vMapUv),dFdy(vMapUv));
        vec2 edge=smoothstep(vec2(0.),vec2(.074),min(seat,1.-seat));
        float open=smoothstep(.0,.08,face)*smoothstep(.07,.72,face);
        float interior=(.33+.67*open)*(.46+.54*edge.x*edge.y);
        interior*=1.-.79*smoothstep(.01,.083,length(target-seat));
        vec3 town=panorama(reflect(-eye,axis));
        float light=.192+.416*pow(max(0.,1.-face),3.);
        vec3 color=picture.rgb*(.57+.74*dark)*interior+town*light;
        diffuseColor*=vec4(color+vec3(.009,.017,.031),1.);
      `).replace('#include <color_fragment>','')
  }
  return m
}

export function coating(site:Site){
  const m=site.material(new T.MeshLambertMaterial({vertexColors:true}))
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,site.u)
    s.vertexShader='varying vec3 facadeP,facadeN;\n'+s.vertexShader.replace('#include <project_vertex>',/*glsl*/`
      #include <project_vertex>
      facadeP=(instanceMatrix*vec4(position,1.)).xyz;
      facadeN=normalize(mat3(instanceMatrix)*normal);
    `)
    s.fragmentShader=panoramaHeader+s.fragmentShader
      .replace('#include <color_fragment>',/*glsl*/`
        #include <color_fragment>
        vec3 axis=normalize(facadeN);
        vec3 eye=normalize(cameraPosition-facadeP);
        float face=max(.0,dot(eye,axis));
        float pane=step(.048,vColor.b-vColor.r)*step(.092,vColor.b)*step(vColor.g,.147);
        vec3 town=panorama(reflect(-eye,axis));
        float light=.29+.51*pow(max(0.,1.-face),3.);
        totalEmissiveRadiance+=town*(.024+light*pane);
      `)
  }
  return m
}

/** The windows sit behind the fixed enamel strip. The glass sees the
 * same procedural skyline as the office towers. Inside, a car keeps
 * its seating pattern as it turns and runs on to the next station. */
export function commute(site:Site){
  const windows=new T.InstancedMesh(new T.PlaneGeometry(),passengers(site),fleet*14)
  windows.name='Skyway passengers'
  windows.frustumCulled=false
  windows.setColorAt(0,new T.Color())
  windows.instanceColor!.setUsage(T.DynamicDrawUsage)
  windows.instanceMatrix.setUsage(T.DynamicDrawUsage)
  site.root.add(reflect(windows))
  const local=new T.Matrix4(),at=new T.Matrix4(),size=new T.Vector3(),ink=new T.Color()
  const motor=panes(true),middle=panes(false)
  let n=0
  return {
    smooth:coating(site),
    pass(matrix:T.Matrix4,j:number,body:number){
      const rows=body===0?middle:motor
      for(const side of [-1,1])for(let k=0;k<rows.length;k++){
        const {z,w}=rows[k]
        local.makeRotationY(side*Math.PI*.5)
        local.scale(size.set(w,1.246,1))
        local.setPosition(side*1.565,-2.147,z)
        windows.setMatrixAt(n,at.multiplyMatrices(matrix,local))
        ink.r=(j*7+(body+1)*11+3*(side+1)+k*3)%25
        windows.setColorAt(n++,ink)
      }
    },
    finish(){
      publish(windows,n)
      windows.instanceColor!.needsUpdate=true
      n=0
    },
  }
}
