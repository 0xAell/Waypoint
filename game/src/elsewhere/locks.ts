import * as T from 'three'
import {Builder} from '../core/builder'
import {Rng} from '../core/math'
import {elevation} from '../manhattan/line'
import {floor,porcelain,silver} from './atrium'
import {atmosphere} from './horizon'
import {film,silver as glass} from './film'
import {onRamp} from './skyports'
import {bank,farBank,nearBank,reservoir,reservoirs} from './watershed'
import {pin,scatter,type Pin} from './props'
import type {Site} from './site'

function planting(site:Site){
  const m=new T.MeshLambertMaterial({vertexColors:true})
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,site.u)
    s.vertexShader='varying vec3 edge;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      edge=position;
    `)
    s.fragmentShader='varying vec3 edge; uniform sampler2D field;\n'+s.fragmentShader.replace('#include <color_fragment>',/*glsl*/`
      vec2 p=edge.xz;
      vec4 ground=texture2D(field,p*.072);
      vec4 leaf=texture2D(field,p*.49);
      float height=ground.r*.51+ground.y*.29+leaf.z*.2;
      vec3 turf=mix(vec3(.027,.104,.049),vec3(.218,.378,.103),smoothstep(.24,.82,height));
      float flower=smoothstep(.659,.93,.44*leaf.y+.46*ground.y+.1*leaf.w);
      turf=mix(turf,vec3(.769,.205,.17),flower);
      float slabs=mod(p.y,2.13);
      vec3 stone=vec3(.446,.478,.481)*(.93+.16*ground.z-.189*step(slabs,.019));
      diffuseColor.rgb=mix(stone,turf,smoothstep(.29,.57,vColor.r));
    `)
  }
  const shore=new T.Mesh(bank(),m)
  shore.receiveShadow=true
  shore.name='Collector walks'
  site.root.add(shore)
}

function pond(site:Site,image:ReturnType<typeof film>){
  // The pools and streets share a single prepass. A few metres of
  // height variation across a reach are softened by the moving normals.
  const m=new T.ShaderMaterial({
    uniforms:{...site.u,...image},
    vertexShader:/*glsl*/`
      varying vec3 water;
      void main(){
        water=position;
        gl_Position=projectionMatrix*viewMatrix*vec4(water,1.);
      }
    `,
    fragmentShader:atmosphere+glass+/*glsl*/`
      varying vec3 water;
      void main(){
        vec3 view=water-cameraPosition;
        float d=length(view);
        view/=max(.01,d);
        vec2 p=water.xz;
        vec4 a=texture2D(field,p*vec2(.028,.054)+seconds*vec2(.011,.021));
        vec4 b=texture2D(field,p.yx*vec2(.103,.172)-seconds*.036+a.xy*.012);
        vec2 slope=(a.rg-.5)*.072+(b.gb-.5)*.041;
        vec3 r=reflect(view,normalize(vec3(slope.x,1.,slope.y)));
        vec3 ray=reflection(water,slope*vec2(.24,.61),mix(fogTone,gradient(r),.58));
        float edge=pow(max(0.,1.+view.y),4.);
        vec3 turquoise=vec3(.021,.245,.216)*(.68+.37*a.r+.13*b.z)*(1.-.81*dark);
        vec3 col=mix(turquoise,ray,.29+.48*edge);
        float sun=pow(max(0.,dot(r,solar)),2157.);
        col+=glowTint*3.74*sun;
        float mist=1.-exp(-fogRate*fogRate*d*d);
        col=mix(col,fogTone,max(cloud,mist));
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })
  const mesh=new T.Mesh(reservoir(),m)
  mesh.name='Water gardens'
  mesh.renderOrder=4
  site.root.add(mesh)
}

function embankment(site:Site){
  const walks:Pin[]=[],rails:Pin[]=[],posts:Pin[]=[],fixtures:Pin[]=[]
  const widths=reservoirs.map(p=>p.hi)
  widths.push(reservoirs[reservoirs.length-1].lo)
  for(const z of widths){
    const a=farBank(z)-3.61,b=nearBank(z)+3.69
    const x=(a+b)*.5
    const y=elevation(z)+.33
    walks.push(pin(x,y,z,0,[b-a,1,1]))
    for(const sign of [-1,1]){
      const d=z+sign*1.57
      rails.push(pin(x,y,d,0,[b-a,1,1]))
      const n=Math.ceil((b-a)/4.87)
      for(let i=0;i<=n;i++){
        const support=pin(a+i*(b-a)/n,y,d)
        posts.push(support)
        if(i%3===0)fixtures.push(support)
      }
    }
  }
  const bridge=new Builder('indexed')
  bridge.box(1,6.26,2.69,0x536970,[0,-3.17,0])
  bridge.box(1,.31,3.47,porcelain,[0,-.12,0])
  const railing=new Builder('indexed')
  for(const y of [.29,.65,1.079])railing.box(1,.074,.067,silver,[0,y,0])
  const post=new Builder('indexed')
  post.box(.137,1.11,.143,floor,[0,.56,0])
  const light=new Builder('indexed')
  light.box(.181,.207,.196,0x92effa,[0,1.069,0],undefined,1+site.light.dark*2.77)
  scatter(site,'Lock gates',bridge,site.paint,walks,{far:557,mirror:true})
  scatter(site,'Handrails',railing,site.paint,rails,{far:334})
  scatter(site,'Steps to the water',post,site.paint,posts,{far:276})
  scatter(site,'Lock beacons',light,site.lit,fixtures,{far:298,mirror:true})
}

export function locks(site:Site,image:ReturnType<typeof film>){
  planting(site)
  pond(site,image)
  embankment(site)
  const rng=new Rng(239104),plants:Pin[]=[]
  for(const {lo,hi} of reservoirs){
    for(let j=0;j<42;j++){
      const z=rng.range(lo+6,hi-6)
      const x=farBank(z)-rng.range(5,18)
      plants.push(pin(x,elevation(z)+.19,z,rng.next()*6.28,rng.range(1.26,2.69)))
    }
    for(let j=0;j<7;j++){
      const z=rng.range(lo+7,hi-7)
      if(onRamp(z,2.36)||z>hi-36&&rng.chance(.63))continue
      const x=nearBank(z)+rng.range(1.69,2.87)
      const scale=rng.range(.69,1.41)
      plants.push(pin(x,elevation(z)+.227,z,rng.next()*6.28,scale))
    }
  }
  return plants
}
