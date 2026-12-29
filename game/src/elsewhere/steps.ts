import * as T from 'three'
import {Builder} from '../core/builder'
import {elevation,FIFTH,half,MADISON} from '../manhattan/line'
import {footsteps} from './footsteps'
import {pin,rod,scatter,wire,type Pin} from './props'
import type {Site} from './site'
import type {Lot} from './village'

const snow=0xf3f7ff,metal=0x292d36,wood=0x7d503e,red=0xb52817,gold=0xe68b43,navy=0x235171

function tracks(site:Site,homes:Lot[]){
  const points:number[]=[],uv:number[]=[],index:number[]=[]
  for(const {x,z,style,scale} of homes){
    const avenue=x<90?FIFTH:MADISON,side=Math.sign(x-avenue)
    const gate=avenue+side*(half(avenue)+1.41)
    const porch=x-side*(style===0?4.36:5.23)*scale
    const i=points.length/3
    for(const u of [Math.min(gate,porch),Math.max(gate,porch)])for(const v of [z-1.67,z+1.67]){
      points.push(u,elevation(v)+.176,v)
      uv.push(v-z,(u-gate)*side)
    }
    index.push(i,i+1,i+2,i+1,i+3,i+2)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(index)
  geo.computeVertexNormals()
  const mat=new T.MeshLambertMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2})
  mat.customProgramCacheKey=()=>'chalet-tracks'
  mat.onBeforeCompile=s=>{
    s.uniforms.field=site.u.field
    const pass='varying vec2 metres,groundUV;\n'
    s.vertexShader=pass+s.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      metres=uv;
      groundUV=position.xz;
    `)
    s.fragmentShader=pass+`
      uniform sampler2D field;
      float periodic(float x,float period){return abs(mod(x+period*.5,period)-.5*period);}
      float stripe(float d,float r,float aa){return 1.-smoothstep(r-aa*.61,r+aa*.61,abs(d));}
      ${footsteps}
    `+s.fragmentShader.replace('#include <color_fragment>',`
      float aa=max(.003,length(fwidth(metres)));
      vec4 chunks=texture2D(field,groundUV*.061);
      vec4 grit=texture2D(field,groundUV*.391);
      float track=boot(metres,.59,.22,aa,.93,grit.y);
      track+=.83*boot(-metres,.62,.28,aa,chunks.r,grit.x);
      float rim=abs(metres.x+.12*(chunks.y-.51))+.29*(grit.r-.5)+.213*(chunks.r-.5);
      float walk=(1.-smoothstep(.63,1.49,rim))*smoothstep(.0,1.49,metres.y);
      float trace=1.-smoothstep(.041,.171,aa);
      float slush=.51*chunks.x+.31*grit.g+.18*grit.a;
      diffuseColor.rgb=mix(vec3(.287,.302,.334),vec3(.762,.825,.879),slush);
      diffuseColor.rgb*=1.-.72*trace*track;
      diffuseColor.a=walk*.87;
    `)
  }
  const paths=new T.Mesh(geo,mat)
  paths.receiveShadow=true
  paths.name='Packed chalet paths'
  site.root.add(paths)
}

function rack(){
  const b=new Builder('indexed')
  b.box(1.884,.106,.116,wood,[0,.947,0])
  b.box(1.903,.06,.127,snow,[0,1.013,0])
  for(const s of [-1,1]){
    b.box(.117,1.18,.163,wood,[s*.731,.57,0])
    b.box(.13,.095,.171,snow,[s*.731,1.188,0])
  }
  for(let j=0;j<4;j++){
    const x=-.391+.231*j,accent=j<2?red:navy
    const k=j<2?1.94:1.76
    b.box(.169,k,.036,accent,[x,k*.5,.152],[-.17,0,0])
    for(const h of [.29,.32,.731,.799]){
      b.box(.171,.069,.041,h<.31||h>.75?snow:gold,[x,h*k,.152-(h-.5)*k*.171],[-.17,0,0])
    }
    b.box(.17,.234,.036,accent,[x,k+.079,.034],[.36,0,0])
    for(const h of [.677,.977])b.box(.139,.147,.152,metal,[x,h,.227],[-.17,0,0])
  }
  for(const sign of [-1,1]){
    const x=sign*.612
    rod(b,[x,.029,.36],[x,1.447,.08],.022,metal,5)
    b.cyl(.081,.096,.029,metal,[x,.168,.326],undefined,7)
    b.cyl(.044,.046,.294,gold,[x,1.366,.086],[-.18,0,0],7)
  }
  return b
}

function supplies(){
  const b=new Builder('indexed')
  for(let j=0;j<4;j++)for(let i=0;i<6-j;i++){
    const x=(i-.5*(5-j))*.292,y=.143+.247*j
    b.cyl(.14,.139,.69,0x55372b,[x,y,0],[Math.PI*.5,0,0],8)
    b.cyl(.116,.118,.019,j%2?0xc68552:0xe8c483,[x,y,.346],[Math.PI*.5,0,0],8)
  }
  b.box(1.02,.106,.81,snow,[0,1.056,0])
  return b
}

function sled(){
  const b=new Builder('indexed')
  for(const s of [-1,1]){
    const x=s*.343
    b.box(.052,.055,1.534,metal,[x,.038,0])
    rod(b,[x,.041,.749],[x,.165,.932],.035,metal,5)
    rod(b,[x,.165,.932],[x,.311,.91],.035,metal,5)
    for(const z of [-.593,.51])b.box(.062,.282,.088,wood,[x,.182,z])
    wire(b,[x,.264,.899],[x*.46,.067,1.719],.015,red,.081,5)
  }
  for(const z of [-.597,.511])b.box(.85,.087,.093,wood,[0,.31,z])
  for(let i=-2;i<=2;i++)b.box(.135,.063,1.51,i%2?red:gold,[i*.158,.369,0])
  return b
}

/** Keep gates aligned with the swept path. A pair of touring skis, a
 * sled or split logs are always on the house side of the gate. */
export function stoops(site:Site,homes:Lot[]){
  tracks(site,homes)
  const entries:Pin[]=[],ski:Pin[]=[],logs:Pin[]=[],sleighs:Pin[]=[]
  for(const [i,{x,z,angle,style,scale}] of homes.entries()){
    const avenue=x<90?FIFTH:MADISON,side=Math.sign(x-avenue)
    const at=avenue+side*(half(avenue)+5.2)
    for(const v of [z-1.771,z+1.771])entries.push(pin(at,elevation(v)+.17,v,angle))
    const wall=x-side*(style===0?4.19:5.12)*scale
    const a=z+side*2.92*scale,b=z-side*3.07*scale
    if(i%4!==2)ski.push(pin(wall-side*.927,elevation(a)+.174,a,angle))
    if(i%3!==1)logs.push(pin(wall-side*.526,elevation(b)+.177,b,angle))
    if(i%3===1)sleighs.push(pin(at+side*2.027,elevation(b)+.174,b,angle-.381))
  }
  const post=new Builder('indexed'),lantern=new Builder('indexed')
  post.box(.232,1.04,.231,wood,[0,.519,0])
  post.box(.282,.118,.282,metal,[0,1.001,0])
  lantern.cyl(.107,.098,.298,0xffc474,[0,1.191,0],undefined,6,1.24+site.light.dark)
  post.cone(.223,.207,metal,[0,1.407,0],undefined,6)
  post.cone(.204,.166,snow,[0,1.472,0],undefined,6)
  scatter(site,'Larch gateposts',post,site.paint,entries,{far:98,cast:true})
  scatter(site,'Porch lanterns',lantern,site.lit,entries,{far:142})
  scatter(site,'Touring skis',rack(),site.paint,ski,{far:77,cast:true})
  scatter(site,'Wood for the hearth',supplies(),site.paint,logs,{far:58})
  scatter(site,'Wooden sleds',sled(),site.paint,sleighs,{far:74,cast:true})
}
