import * as T from 'three'
import {Builder,canvasTexture} from '../core/builder'
import {Rng} from '../core/math'
import {type as letter,type Pen} from './lettering'
import type {Site} from './site'

const dark='#242022',brass='#cf9a52',wood='#6d462b'
const coats=['#66392c','#24343c','#213831','#362f3a','#7c3726','#352722']
const face=['#edb578','#d18b4b','#77462b','#d2874b','#975a37','#e6b88b']
const hair=['#1e1719','#5e3322','#523723','#272322','#672a16']
function oval(g:Pen,x:number,y:number,w:number,h:number,c:string,rot=0){
  g.fillStyle=c
  g.beginPath();g.ellipse(x,y,w,h,rot,0,Math.PI*2);g.fill()
}

function rider(g:Pen,rng:Rng,x:number,y:number){
  const turn=rng.pick([-1,1])
  const skin=rng.pick(face)
  const black=rng.pick(hair)
  const coat=rng.pick(coats)
  g.save()
  g.translate(x,y);g.scale(turn,1)
  oval(g,0,44,37,24,coat)
  g.fillStyle=coat;g.fillRect(-31,46,63,49)
  g.fillStyle=dark
  g.fillRect(-21,42,2,37)
  g.fillRect(25,42,2,37)
  g.fillStyle=brass
  for(let j=0;j<4;j++)g.fillRect(9,37+11*j,3,3)
  oval(g,3,19,9,12,skin)
  oval(g,1,2,16,14,skin)
  oval(g,-3,-2,18,14,black)
  oval(g,9,3,9,12,skin)
  oval(g,16,4,4,2,skin,.29)
  oval(g,14,3,2,1,dark)
  oval(g,15,10,3,.8,'#62302a')
  oval(g,1,6,3,4,skin)
  oval(g,-12,7,7,8,black)
  if(rng.chance(.7)){
    oval(g,1,-11,23,11,coat)
    g.fillStyle=coat;g.fillRect(-21,-13,43,9)
    oval(g,3,-4,29,2.6,black)
    g.fillStyle=black
    g.fillRect(-21,-8,43,3)
  }
  if(rng.chance(.47)){
    g.save();g.rotate(-.24)
    g.fillStyle='#e9d5ab';g.fillRect(11,39,38,41)
    g.fillStyle=dark;g.fillRect(14,43,32,4)
    for(let j=0;j<6;j++)for(const u of [14,31])g.fillRect(u,51+j*4,15,1)
    oval(g,19,63,9,5,skin)
    g.restore()
  }
  g.restore()
}


function driver(g:Pen){
  const coat='#243747',black='#231919'
  oval(g,40,100,43,32,coat)
  g.fillStyle='#865237'
  g.fillRect(32,57,17,17)
  const skin=g.createRadialGradient(46,45,3,36,57,20)
  skin.addColorStop(0,'#e7ae74')
  skin.addColorStop(1,'#9f613f')
  oval(g,40,52,19,9,'#965633')
  g.fillStyle=skin
  g.beginPath();g.ellipse(40,52,15,19,0,0,6.29);g.fill()
  for(const sign of [-1,1]){
    const x=40+6*sign
    oval(g,x,49,4,1.5,black)
    oval(g,x,52,2,1.5,black)
    oval(g,x-sign*2,61,5,2,wood,.12*sign)
    g.fillStyle=brass
    for(const y of [80,92,104])g.fillRect(x, y,3,3)
    g.fillRect(x+sign*15-5,73,10,2)
  }
  oval(g,40,57,2,3,'#955437')
  oval(g,40,65,4,1,'#663429')
  oval(g,40,35,22,9,coat)
  g.fillStyle=coat;g.fillRect(22,35,36,8)
  g.fillStyle=brass;g.fillRect(22,40,36,2)
  oval(g,40,43,17,4,black)
  oval(g,40,35,4,5,brass)
  g.fillStyle=dark;g.fillRect(0,99,80,13)
  for(const x of [19,56])oval(g,x,98,10,5,'#ca8e57')
}

function saloon(g:Pen,i:number){
  const rng=new Rng(4277+i)
  const light=g.createRadialGradient(42,0,2,41,16,126)
  light.addColorStop(0,'#fff5d9')
  light.addColorStop(.58,i%4?'#e4bf80':'#f4d089')
  light.addColorStop(1,'#a66437')
  g.fillStyle=light;g.fillRect(0,0,80,112)
  g.fillStyle=wood
  g.fillRect(0,6,80,3)
  g.fillRect(0,86,80,26)
  g.fillRect(1,0,4,112)
  g.fillRect(76,0,4,112)
  g.fillStyle=brass;g.fillRect(5,87,70,3)
  if(i<24)for(let j=0;j<2;j++){
    const x=18+44*j
    g.fillStyle=wood
    g.fillRect(x,0,2,16)
    oval(g,x+1,20,7,6,wood)
    oval(g,x+1,20,5,4,'#e1c18f')
  }
  if(i<24){
    if(i%7!==1)rider(g,rng,rng.range(18,53),rng.range(51,102))
    if(i%5===2)rider(g,rng,72,rng.range(49,89))
  }
  if(i===24)driver(g)
  const glaze=g.createLinearGradient(9,0,35,112)
  glaze.addColorStop(0,'#7f959144')
  glaze.addColorStop(.44,'#453f3730')
  glaze.addColorStop(.46,'#acdee61e')
  glaze.addColorStop(1,'#1f29314b')
  g.fillStyle=glaze;g.fillRect(0,0,80,112)
}

function passengerAtlas(site:Site){
  const map=site.texture(canvasTexture(1024,448,g=>{
    for(let i=0;i<32;i++){
      g.save()
      g.translate(128*(i%8),112*Math.floor(i/8))
      g.beginPath();g.rect(0,0,128,112);g.clip()
      if(i<26){
        g.scale(1.6,1)
        saloon(g,i)
      }else if(i<28){
        g.fillStyle='#1a2725';g.fillRect(0,0,128,112)
        g.fillStyle=brass;g.fillRect(0,6,128,4);g.fillRect(0,102,128,4)
        letter(g,i===26?'EAST RIVER':'WEST SIDE',64,56,78,118,'#ffebbc','"Barlow Condensed",sans-serif')
      }else if(i===31){
        g.fillStyle='#27433c';g.fillRect(0,0,128,112)
        g.strokeStyle=brass;g.lineWidth=2.2;g.strokeRect(3,10,122,92)
        letter(g,'CROSSTOWN',64,57,71,110,'#f7d18d')
      }else{
        const c=i===28?'#fff5c8':i===29?'#ff2d10':'#5c301e'
        oval(g,64,56,62,54,'#6e421f')
        oval(g,64,56,53,47,c)
        oval(g,54,46,21,19,i===28?'#fffcdb':i===29?'#ff341a':'#633628')
      }
      g.restore()
    }
  }))
  map.anisotropy=4
  return map
}

/** One pane per window. Cars carry their own rush-hour seating pattern
 * as well as the driver, destination blind and tail lamps. */
export function commuters(site:Site){
  const panels=new Builder('indexed')
  const pane=new T.PlaneGeometry()
  function tile(id:number,x:number,y:number,z:number,w:number,h:number,angle:number){
    panels.add(pane,new T.Color(id,0,0),[x,y,z],[0,angle,0],[w,h,1])
  }
  for(const s of [-1,1]){
    const along=s===1?0:Math.PI
    const across=s*Math.PI*.5
    const side=s===1?0:12
    for(let j=0;j<10;j++)tile(side+j,j*.92-4.14,2.28,s*1.485,.674,.989,along)
    for(const k of [-1,1]){
      tile(side+(k>0?10:11),k*5.29,2.29,s*1.472,.638,.886,along)
      tile(s>0&&k>0?24:25,s*6.137,2.43,k*.876,.566,.934,across)
      tile(s>0?28:29,s*6.219,1.36,k*.876,.319,.319,across)
    }
    tile(26,s*6.154,3.105,0,2.05,.309,across)
    tile(31,0,1.266,s*1.441,2.14,.31,along)
  }
  const g=panels.geometry()
  const picture=new Float32Array(g.attributes.position.count)
  const uv=new Float32Array(picture.length*2)
  for(let i=0;i<picture.length;i++){
    const k=i%4
    picture[i]=g.attributes.color.getX(i)
    uv[i*2]=pane.attributes.uv.getX(k)
    uv[i*2+1]=pane.attributes.uv.getY(k)
  }
  g.deleteAttribute('color')
  g.setAttribute('picture',new T.BufferAttribute(picture,1))
  g.setAttribute('uv',new T.BufferAttribute(uv,2))
  const m=site.material(new T.MeshBasicMaterial({map:passengerAtlas(site),alphaTest:.48}))
  m.onBeforeCompile=s=>{
    s.uniforms.dark=site.u.dark
    const varying='varying float shine; varying vec2 paneUV,offset; varying float interior;\n'
    s.vertexShader=varying+'attribute float picture; uniform float dark;\n'+s.vertexShader
      .replace('#include <uv_vertex>',/*glsl*/`
        #include <uv_vertex>
        float tile=picture;
        float car=instanceColor.y;
        shine=.81+.91*dark;
        if(picture<24.){
          tile=mod(picture+instanceColor.x,24.);
        }else if(picture==24.&&car>.5)tile=25.;
        else if(picture==26.)tile=instanceColor.z>0.?26.:27.;
        else if(picture==31.)shine=.59+.36*dark;
        else if(picture>=28.){
          bool head=picture==28.&&car<.5;
          bool tail=picture==29.&&car>2.5;
          tile=head?28.:tail?29.:30.;
          shine=head?3.27:tail?2.17:.17;
        }
        vec2 cell=vec2(mod(tile,8.),3.-floor(tile*.125));
        vMapUv=(cell+.019+.962*uv)/vec2(8.,4.);
        vec3 at=(instanceMatrix*vec4(position,1.)).xyz;
        vec3 axis=normalize(mat3(instanceMatrix)*normal);
        vec3 eye=normalize(cameraPosition-at);
        float face=max(.19,dot(eye,axis));
        interior=1.-step(26.,picture);
        paneUV=uv;
        offset=-vec2(dot(eye,vec3(axis.z,0.,-axis.x)),eye.y)*vec2(.229,.182)/face*interior;
      `)
    s.fragmentShader=varying+s.fragmentShader
      .replace('#include <map_fragment>',/*glsl*/`
        vec2 at=paneUV+offset*.39;
        vec2 reach=clamp(at,0.,1.);
        vec2 coord=vMapUv+(reach-paneUV)*.962/vec2(8.,4.);
        vec4 picture=textureGrad(map,coord,dFdx(vMapUv),dFdy(vMapUv));
        float edge=length(reach-at);
        float strip=1.-smoothstep(.0,.096,min(reach.x,1.-reach.x));
        float darken=1.-interior*(.28*strip+.32*smoothstep(.001,.089,edge));
        picture.rgb*=darken;
        float gleam=smoothstep(.1,.83,paneUV.y+offset.y-.231*paneUV.x);
        picture.rgb+=vec3(.106,.119,.14)*gleam*interior;
        diffuseColor*=picture;
      `)
      .replace('#include <color_fragment>','diffuseColor.rgb*=shine;')
  }
  const mesh=new T.InstancedMesh(g,m,128)
  mesh.name='Clerestory lights'
  mesh.setColorAt(0,new T.Color())
  mesh.instanceColor!.setUsage(T.DynamicDrawUsage)
  return mesh
}
