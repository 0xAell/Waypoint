import * as T from 'three'
import {Builder} from '../core/builder'
import {lerp} from '../core/math'
import {elevation,latitude} from '../manhattan/line'
import {reflect} from './film'
import {rod,wire} from './props'
import {distant,ridgeAt} from './relief'
import type {Site} from './site'

const sag=[16,7.1,5.72,7.6,8.9,17]
const radius=2.38,bend=radius*Math.PI

// Opening a relief save halfway through a crossing must put every cabin
// and its hanger back on the same piece of wire.
export const cableways=[93,87,82,75,68,62].map((i,k)=>{
  const z=latitude(i)-39
  const angle=[.09,-.251,.14,-.061,.17,-.19][k]
  const y=elevation(z)
  const hill=(u:number)=>ridgeAt(78+Math.cos(angle)*(u-78),z-Math.sin(angle)*(u-78))-y
  // Pick the first shoulder high enough on each side to carry the lift.
  let start=-698,end=792
  while(hill(start)<88&&start>-1400)start-=41
  while(hill(end)<88&&end<1470)end+=41
  const anchors=[start,-274,-53,80,233,418,end]
  const levels=[hill(start)+9,Math.max(49,hill(-274)+28),29.3,24.5,34,Math.max(53,hill(418)+28),hill(end)+9]
  const length=end-start,circuit=2*(length+bend)
  return {z,y,angle,offset:k*314.87,circuit,speed:4.26+.14*(k%3),anchors,levels,start,end,length,cars:Math.round(circuit/96)}
})

function height(line:typeof cableways[number],x:number){
  const {anchors,levels}=line
  let i=0
  while(i<anchors.length-2&&anchors[i+1]<x)i++
  const t=(x-anchors[i])/(anchors[i+1]-anchors[i])
  return lerp(levels[i],levels[i+1],t)-4*sag[i]*t*(1-t)
}

/** Distance along the closed cable. Each return bends through half
 * a turn around a horizontal bullwheel at constant chain speed. */
export function suspension(line:typeof cableways[number],s:number){
  const {start,end,length}=line
  let u,v,turn
  const d=s%line.circuit
  if(d<length){
    u=start+d;v=radius;turn=0
  }else if(d<length+bend){
    turn=(d-length)/radius
    u=end+radius*Math.sin(turn)
    v=radius*Math.cos(turn)
  }else if(d<2*length+bend){
    u=end-(d-length-bend);v=-radius;turn=Math.PI
  }else{
    turn=Math.PI+(d-2*length-bend)/radius
    u=start+radius*Math.sin(turn)
    v=radius*Math.cos(turn)
  }
  const a=line.angle,c=Math.cos(a),r=Math.sin(a)
  return {
    x:78+c*(u-78)+r*v,
    y:line.y+height(line,Math.max(start,Math.min(end,u))),
    z:line.z-r*(u-78)+c*v,
    yaw:a+turn,
  }
}

const steel=0x434f5b,red=0xd9401c,white=0xf4ebcc,ink=0x17272e,gold=0xf6ae45

function towers(line:typeof cableways[number]){
  const {anchors,levels}=line
  const b=new Builder('indexed')
  for(const [j,x] of anchors.entries()){
    const y=levels[j],u=x-78
    if(j===0||j===anchors.length-1){
      b.box(16,23,14,0x696869,[u,y-15.48,0])
      b.box(18,1.4,15,0xd7e3eb,[u,y-4.44,0])
      b.box(17,1.46,13,red,[u,y+1.26,0])
      b.box(17.48,.57,13.7,white,[u,y+2.07,0])
      b.cyl(radius,radius,.27,steel,[u,y,0],undefined,18)
      const face=j===0?1:-1
      b.box(1.07,4.86,12.67,steel,[u-7.819*face,y-1.744,0])
      b.box(.491,3.48,14.13,0x423938,[u+7.97*face,y-6.991,0])
      for(let k=0;k<7;k++)b.box(.543,2.12,1.426,k%3===1?gold:0x314b61,[u+7.97*face,y-6.788,1.945*(k-3)])
      for(const side of [-1,1]){
        b.box(.758,4.89,2.84,steel,[u+8.136*face,y-1.74,side*5.377])
        b.box(1.036,3.241,1.844,0x293c4a,[u+8.136*face,y-1.69,side*5.377])
        b.box(.737,1.374,1.084,gold,[u+8.374*face,y-1.48,side*5.377])
        b.box(16,4.9,.23,steel,[u,y-1.74,side*6.2])
        for(let i=0;i<9;i++)b.box(1.57,2.71,.25,0x527084,[u-7.04+1.76*i,y-1.73,side*6.2])
      }
    }else{
      b.cyl(.582,1.25,y+32,steel,[u,(y-32)/2,0],undefined,10)
      b.cyl(1.253,1.253,35,0x808590,[u,-15.1,0],undefined,9)
      b.box(.63,.54,6.31,steel,[u,y-.68,0])
      for(const side of [-1,1]){
        rod(b,[u,y-3.1,0],[u,y-.76,side*2.27],.129,steel)
        b.box(3.27,.24,.224,steel,[u,y-.319,side*2.14])
        for(let k=0;k<4;k++){
          b.cyl(.18,.18,.241,ink,[u-1.02+k*.68,y-.178,side*radius],[Math.PI*.5,0,0],8)
        }
        b.box(.11,.8,.24,gold,[u,y-.195,side*2.91])
      }
      b.cyl(.703,.703,.53,red,[u,y-5.39,0],undefined,9)
    }
    if(j===0)continue
    for(const side of [-radius,radius]){
      wire(b,[anchors[j-1]-78,levels[j-1],side],[u,y,side],.046,ink,sag[j-1],22)
    }
  }
  return b
}

function cabin(){
  const b=new Builder('indexed'),l=new Builder('indexed')
  const shape=new T.Shape()
  shape.moveTo(-1.512,-2.51)
  shape.lineTo(1.512,-2.51)
  shape.lineTo(1.437,-3.12)
  shape.quadraticCurveTo(1.409,-3.401,1.13,-3.401)
  shape.lineTo(-1.13,-3.401)
  shape.quadraticCurveTo(-1.409,-3.401,-1.437,-3.12)
  shape.closePath()
  b.extrude(shape,1.99,red,[0,0,-.995],undefined,.076,4)
  b.box(3.146,.147,2.228,white,[0,-2.59,0])
  b.box(3.081,1.31,2.088,0x37556b,[0,-1.928,0])
  b.box(3.198,.239,2.269,red,[0,-1.22,0])
  b.box(3.075,.118,2.211,white,[0,-1.064,0])
  b.box(2.53,.134,1.84,ink,[0,-3.53,0])
  b.box(1.148,.214,.34,steel,[0,-.045,0])
  rod(b,[-.28,-.998,.07],[.21,.016,.07],.105,ink)
  rod(b,[.29,-.998,.07],[.21,.016,.07],.091,ink)
  for(const sign of [-1,1]){
    const z=sign*1.067
    b.box(3.106,.081,.091,ink,[0,-2.452,z])
    b.box(.089,1.86,.095,ink,[.04,-2.214,z])
    for(const u of [-1.49,-.726,.789,1.49]){
      b.box(.079,1.222,.09,white,[u,-1.9,z])
    }
    b.box(.091,1.16,.098,white,[sign*1.546,-1.9,0])
    b.box(.25,.061,.077,ink,[.241,-2.611,z])
    l.box(.587,.077,.096,0xffcb8d,[sign*1.122,-1.431,z],undefined,2.72)
    l.box(.063,.143,.189,0xffe8be,[sign*1.513,-2.912,sign*.786],undefined,2.74)
  }
  return {b,l}
}

export function* ropeway(site:Site){
  // The upper terminal and the ridge behind it share a distant depth
  // projection. Applying the dense street fog here would erase the
  // structure but leave a bright silhouette against the darker slope.
  const cable=new T.MeshLambertMaterial({vertexColors:true,fog:false})
  cable.customProgramCacheKey=()=>'vesper-upper-station'
  cable.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,site.u)
    shader.vertexShader=distant+shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      gl_Position=distant((modelMatrix*vec4(transformed,1.)).xyz);
    `)
    shader.fragmentShader='uniform vec3 fogTone,highSky; uniform float cloud;\n'+shader.fragmentShader
      .replace('#include <opaque_fragment>',`
        float d=length(vViewPosition);
        vec3 haze=mix(highSky,fogTone,.72);
        vec3 body=outgoingLight*(1.-.39*smoothstep(170.,690.,d));
        outgoingLight=mix(body,haze,.82*(1.-exp(-d*.00061)));
        outgoingLight=mix(outgoingLight,fogTone,cloud);
        #include <opaque_fragment>
      `)
  }
  for(const [i,line] of cableways.entries()){
    const station=reflect(towers(line).mesh(cable,false))
    station.position.set(78,line.y,line.z)
    station.rotation.y=line.angle
    station.name='Vesper aerial tramway'
    site.root.add(station)
    site.move.push(()=>{station.visible=Math.abs(site.focus.z-line.z)<(site.small?339:528)})
    if(i%2===1)yield
  }
  const {b,l}=cabin()
  const cars=reflect(new T.InstancedMesh(b.geometry(),site.paint,40))
  const lights=reflect(new T.InstancedMesh(l.geometry(),site.lit,40))
  cars.name='Glacier cabins'
  lights.name='Reading lights'
  cars.castShadow=cars.receiveShadow=true
  cars.frustumCulled=lights.frustumCulled=false
  const matrix=new T.Matrix4()
  const rotation=new T.Euler()
  site.root.add(cars,lights)
  site.move.push(()=>{
    let count=0
    for(const line of cableways){
      if(Math.abs(site.focus.z-line.z)>430)continue
      for(let k=0;k<line.cars;k++){
        const car=suspension(line,line.speed*site.time+line.offset+k*line.circuit/line.cars)
        if(Math.abs(car.x-site.focus.x)>327||Math.abs(car.z-site.focus.z)>314)continue
        const sway=.017*Math.sin(site.time*1.21+car.x*.27+k)
        matrix.makeRotationFromEuler(rotation.set(sway,car.yaw,0,'YXZ'))
        matrix.setPosition(car.x,car.y,car.z)
        cars.setMatrixAt(count,matrix)
        lights.setMatrixAt(count++,matrix)
      }
    }
    for(const mesh of [cars,lights]){
      mesh.count=count
      mesh.visible=count>0
      mesh.boundingSphere=null
      mesh.instanceMatrix.needsUpdate=true
    }
  })
}
