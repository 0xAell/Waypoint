import * as T from 'three'
import {Rng} from '../core/math'
import {Sculpt} from '../passengers/sculpt'
import {Beat,Local,type Hat,type Outfit} from '../world/footfall'
import {dress} from '../world/nightDress'
import type {Point} from './addresses'
import {attention} from './attention'
import type {Room} from './rooms'
import {lamps} from './ceiling'
import {finishes} from './finishes'

const skins=['#dfa069','#a45d3e','#bb704f','#f2be9f','#7b442f','#eaa77b','#c18050','#ce8462']
const colors=['#362222','#443439','#221f22','#593227','#997347','#dcbd99','#bab0a3','#a85e34']
const tones=['#345350','#754333','#9b533b','#324562','#8d3042','#412935','#4c704e','#48435d']
const trims=['#8b473c','#476254','#d1944d','#a23d38','#e6bf83','#487281','#c5a58f','#eed5b6']
const hair:Hat[]=['bun','curl','beret','brim','peak','knit']

export function wardrobe(rng:Rng,hat:Hat,apron=false,uniform=false){
  return {hat,coat:rng.pick(tones),trim:rng.pick(trims),skin:rng.pick(skins),hair:rng.pick(colors),
    cloth:rng.pick(['#2a3c46','#554241','#374455','#3e3533']),scale:rng.range(.946,1.069),width:rng.range(.94,1.094),
    apron,uniform,glasses:rng.chance(.34),beard:rng.chance(.21),long:hat==='bun'||rng.chance(.27)}
}

// Keep the existing skinned cloth, hair fibres and highlights. The two
// nearest ceiling lights supply a warm key and fill even after sunset.
function indoorSkin(source:T.MeshPhongMaterial,r:Room){
  const material=source.clone()
  const {entry:e,host}=r
  const face=new T.Vector3(host.u,1.56,-host.d),up=new T.Vector3(0,1,0)
  const lights=lamps(e).sort((a,b)=>a.distanceToSquared(face)-b.distanceToSquared(face))
  const keys=lights.slice(0,2).map(v=>v.sub(face).normalize().applyAxisAngle(up,e.yaw))
  const tint=new T.Color(.872,.941,1.01).lerp(new T.Color(1.09,.786,.539),finishes(e).warmth)
  material.onBeforeCompile=(shader,renderer)=>{
    source.onBeforeCompile(shader,renderer)
    shader.uniforms.roomKey={value:keys[0]}
    shader.uniforms.roomFill={value:keys[1]}
    shader.uniforms.bounce={value:tint}
    shader.fragmentShader='uniform vec3 roomKey,roomFill,bounce;\n'+shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `vec3 first=mat3(viewMatrix)*roomKey;
       vec3 second=mat3(viewMatrix)*roomFill;
       float a=max(0.,.146+.854*dot(normal,first));
       float b=max(0.,.132+.868*dot(normal,second));
       vec3 cloth=diffuseColor.rgb*(vec3(.207,.198,.203)+bounce*(.234+.764*a+.481*b));
       outgoingLight=outgoingLight*.397+cloth;
       #include <opaque_fragment>`)
  }
  material.customProgramCacheKey=()=>'borough-host-1'
  return material
}

// Recurrent staff keep their silhouettes and uniform colours in both
// detail levels. Each apron and badge takes its colour from the house.
const staffLooks:Record<number,Partial<Outfit>>={
  165:{hat:'curl',hair:'#382a28',coat:'#46706c',trim:'#dcbe73',glasses:true,beard:false,long:false},
  248:{hat:'brim',hair:'#35282a',coat:'#39426a',trim:'#b97437',glasses:false,beard:true,long:false},
  283:{hat:'bun',hair:'#241f25',coat:'#5c476c',trim:'#c3bdac',glasses:false,beard:false,long:true},
  421:{hat:'beret',hair:'#744134',coat:'#352e33',trim:'#a8373f',glasses:true,beard:false,long:false},
  660:{hat:'peak',hair:'#362e2a',coat:'#1c4847',trim:'#c59d55',glasses:false,beard:true,long:false},
  728:{hat:'curl',hair:'#b9b5a9',coat:'#2b4050',trim:'#c05827',glasses:true,beard:false,long:false},
  879:{hat:'bun',hair:'#82462a',coat:'#744038',trim:'#cda669',glasses:false,beard:false,long:true},
  1308:{hat:'peak',hair:'#392926',coat:'#742235',trim:'#e2be71',glasses:false,beard:false,long:true},
}
export function staff(r:Room){
  const {entry:e,host}=r
  const rng=new Rng(139175+53135*e.id)
  const apron=['bakery','market','florist','workshop','cafe'].includes(e.kind)
  const uniform=e.kind==='post'||e.kind==='hotel'||e.kind==='apartment'
  const hat=host.task==='bread'?'baker':uniform&&rng.chance(.52)?'peak':rng.pick(hair)
  const look={...wardrobe(rng,hat,apron,uniform),...staffLooks[e.id]}
  return {look,seed:rng.range(0,39)}
}

// Each worker is bound to the actual room, so their hands, the held
// object and the view out to the waiting coach share the same projection.
export function host(r:Room,small:boolean){
  const {entry:e,host}=r
  const {look,seed}=staff(r)
  const localHost=new Local(host.task,Beat.strip(0),look,seed)
  const body=new Sculpt()
  dress(body,localHost,small?1:2)
  const anchor=new T.Group()
  anchor.name=host.name
  anchor.position.set(host.u,0,-host.d)
  anchor.rotation.y=Math.PI
  anchor.add(localHost.root)
  const mesh=body.bind(anchor)
  mesh.material=indoorSkin(mesh.material,r)
  // Street shadow maps stop at the ceiling, including when the street is culled.
  mesh.castShadow=mesh.receiveShadow=false
  const attend=attention(localHost,host,e.yaw+Math.PI,e.y)
  function update(time:number,eye:Point,reduced:boolean,height?:number){
    localHost.pose(time,false,reduced)
    attend(r,time,eye,reduced,height,r.favor==='asked'?r.shelf:undefined)
  }
  return {anchor,actor:localHost,update,dispose(){mesh.skeleton.dispose();mesh.material.dispose()}}
}
