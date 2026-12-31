import * as T from 'three'
import {scatter,type Pin} from '../../elsewhere/props'
import type {Motion,Weather,World} from './world'

type Layer=readonly [count:number, width:number,height:number,speed:number,wind:number,colour:number,brightness:number]
const atmosphere:Record<Weather,Layer>={
  snow:[6810,.056,.051,-1.76,1.14,0xf2f8ff,.81],
  ash:[1080,.096,.072,.31,1.38,0xaeacad,.64],
  seeds:[523,.13,.156,.29,.84,0xffefb1,1.12],
  motes:[677,.076,.074,.34,.37,0xffcf83,1.39],
  leaves:[382,.281,.139,-.92,1.35,0xff902f,.89],
  petals:[774,.123,.091,-.44,.97,0xffcfdd,1.08],
  spray:[1724,.088,.053,.4,2.27,0xd2f5ff,.71],
  rain:[6206,.018,.431,-11.14,1.57,0x99cceb,.44],
  embers:[1040,.061,.117,1.21,1.42,0xff8037,2.41],
  stars:[777,.076,.076,-.23,.23,0xe7edff,2.42],
  fireflies:[648,.124,.129,.068,.129,0xcfff81,2.13],
  mist:[277,5.93,2.71,.12,.74,0xbadbd5,.059],
}

/** Individually anchored flakes, petals and windborne sparks. All
 * dimensions use metres and each point wraps well beyond its fade. */
export function air(w:World){
  const {site,rng}=w
  const weather=w.setting.air
  const [count,width,height,fall,gust,tone,opacity]=atmosphere[weather]
  const tag=Object.keys(atmosphere).indexOf(weather)
  const quad=new T.PlaneGeometry(1,1)
  const g=new T.InstancedBufferGeometry()
  g.setIndex(quad.index)
  g.setAttribute('position',quad.attributes.position)
  const seed=new Float32Array(count*3)
  const dist=new Float32Array(count*3)
  for(let i=0;i<count;i++){
    for(let k=0;k<3;k++){
      seed[i*3+k]=rng.next()
      dist[i*3+k]=rng.range(-1,1)
    }
  }
  g.setAttribute('path',new T.InstancedBufferAttribute(seed,3))
  g.setAttribute('type',new T.InstancedBufferAttribute(dist,3))
  g.instanceCount=count
  const glow=['motes','embers','stars','fireflies','seeds'].includes(weather)
  const material=new T.ShaderMaterial({
    uniforms:{...w.brush,wind:{value:new T.Vector4(width,height,fall,gust)},grain:{value:new T.Color(tone)},
      kind:{value:tag},opacity:{value:opacity},lumen:{value:glow?1:0}},
    transparent:true,depthWrite:false,
    blending:glow?T.AdditiveBlending:T.NormalBlending,
    vertexShader:/*glsl*/`
      attribute vec3 path,type;
      uniform vec4 cabin,wind,officeCover;
      uniform float roofHeight;
      uniform vec3 focus,grain,accent,glowTint,skyline;
      uniform float dark,seconds,pressure,passage,breeze,opacity,lumen,sparks;
      uniform int kind;
      varying vec2 uv0;
      varying vec4 fibre;
      void main(){
        float clock=seconds+2.43*(breeze-1.);
        float a=type.z*3.14159+clock*(.96+.44*type.x);
        vec3 region=vec3(73.,29.,73.);
        if(kind==10||kind==11||kind==6)region.y=10.;
        vec3 p=path*region;
        float windage=wind.w*clock;
        p.x+=windage*(.84+.31*type.y)+.61*cos(a*.93)+1.19*sin(.37*clock+p.y);
        p.z+=windage*(.34+.16*type.z)+.81*sin(.57*a);
        p.y+=clock*wind.z*(.83+.31*type.z)+.37*cos(.962*a);
        vec3 origin=focus+vec3(0.,region.y*.43,0.);
        p=origin+mod(p-origin+.5*region,region)-.5*region;
        vec2 delta=p.xz-cabin.xy;
        vec2 local=vec2(dot(delta,vec2(cabin.z,-cabin.w)),dot(delta,cabin.wz));
        float h=p.y-focus.y;
        float clear=max(abs(local.x)-1.66,abs(local.y)-6.37);
        clear=max(clear,h-3.7);
        if(officeCover.z>.0){
          vec2 eave=abs(p.xz-officeCover.xy)-officeCover.zw;
          float under=max(max(eave.x,eave.y),p.y-roofHeight+.5*abs(p.z-officeCover.y));
          clear=min(clear,under);
        }
        float dist=distance(p,cameraPosition);
        float front=1.-smoothstep(.42,2.81,abs(local.x));
        float visible=smoothstep(.0,.51,clear)*smoothstep(.81,3.68,dist);
        visible*=(1.-smoothstep(21.,35.,dist))*smoothstep(-.17,.64,h);
        visible*=1.-smoothstep(.67*region.y,.89*region.y,h);
        visible*=1.-.26*front;
        float light=front*(1.-smoothstep(3.,11.,abs(local.y+13.)))*(1.-smoothstep(1.,3.3,h));
        float opacity0=opacity*(.83+.28*type.y);
        float glow=.94+.13*sin(a+.72*clock);
        float turn=kind==7?-.167:kind==11?.16*sin(a):a*.62;
        vec2 size=wind.xy*(1.+.47*type.z);
        if(kind==10||kind==9||kind==8)opacity0*=.52+.48*cos(a*.91);
        if(kind==5||kind==4)size.x*=.49+.49*abs(cos(a*1.89));
        vec2 q=mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*(position.xy*size);
        vec4 view=viewMatrix*vec4(p,1.);
        view.xy+=q;
        vec3 hue=mix(grain,accent,.15+.17*type.z);
        hue*=1.-.61*dark*(1.-lumen);
        hue+=vec3(1.,.69,.31)*light*.41;
        if(kind==11)hue=mix(skyline,glowTint,.1);
        fibre=vec4(hue*glow,opacity0*sparks*visible*(1.+.193*pressure));
        uv0=position.xy*2.;
        gl_Position=projectionMatrix*view;
      }
    `,
    fragmentShader:/*glsl*/`
      uniform int kind;
      varying vec2 uv0;
      varying vec4 fibre;
      void main(){
        vec2 uv=uv0;
        float r=dot(uv,uv);
        float mask=1.-smoothstep(.22,1.,r);
        if(kind==9||kind==10||kind==8)mask=exp(-r*4.);
        if(kind==11)mask=pow(max(0.,1.-r),2.6);
        if(kind==4||kind==5)mask=1.-smoothstep(.81,1.,abs(uv.y)+uv.x*uv.x);
        if(kind==2){
          float seed=1.-smoothstep(.1,.22,length((uv-vec2(0.,-.52))*vec2(1.4,.66)));
          float down=1.-smoothstep(.43,.57,length((uv-vec2(.0,.41))*vec2(.66,1.03)));
          float stem=(1.-smoothstep(.021,.071,abs(uv.x)))*step(abs(uv.y),.467);
          mask=seed+.57*down+stem;
        }
        gl_FragColor=vec4(fibre.rgb,min(.994,mask*fibre.a));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })
  const wisps=new T.Mesh(g,material)
  wisps.name='Drift · '+weather
  wisps.frustumCulled=false
  wisps.renderOrder=9
  site.root.add(wisps)
  site.move.push(()=>{
    g.instanceCount=site.small?Math.ceil(count*.46):count
    wisps.visible=!site.reduced&&w.brush.sparks.value>.001
  })
}

/** A halo is a small, depth-tested volume around a particular light,
 * never a lens overlay. The glass and bulb are separate solid models. */
export function halos(w:World,pins:Pin[],colour:T.ColorRepresentation,width:number,height=width,
  strength=.32,level?:(w:World)=>number,far=214,lift?:(w:World)=>number,motion?:Motion){
  const site=w.site
  const power={value:strength},heightAt={value:0}
  if(lift)w.play(w=>{heightAt.value=lift(w)})
  if(level)w.play(w=>{power.value=strength*level(w)})
  const m=new T.ShaderMaterial({
    uniforms:{...w.brush,power,heightAt,size:{value:new T.Vector2(width,height)},hue:{value:new T.Color(colour)}},
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:/*glsl*/`
      uniform vec2 size;
      uniform float power,fogRate,heightAt;
      varying float fall;
      varying vec2 projected;
      void main(){
        vec4 q=viewMatrix*instanceMatrix*vec4(0.,heightAt,0.,1.);
        float scale=length(instanceMatrix[0].xyz);
        q.xy+=position.xy*size*scale;
        q.z+=.032*scale;
        fall=power*exp(-fogRate*fogRate*q.z*q.z)*smoothstep(1.,4.,-q.z);
        projected=position.xy*2.;
        gl_Position=projectionMatrix*q;
      }
    `,
    fragmentShader:/*glsl*/`
      uniform vec3 hue;
      varying vec2 projected;
      varying float fall;
      void main(){
        float d=dot(projected,projected);
        float a=pow(max(.0,1.-d),3.)*(.23+.77*exp(-d*11.));
        gl_FragColor=vec4(hue,fall*a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })
  if(motion){
    w.piece('Air around the moving light',pins,b=>b.add(new T.PlaneGeometry(),0xffffff),{
      far,cast:false,receive:false,pigment:m,motion,
    })
    site.root.children.at(-1)!.renderOrder=4
    return
  }
  const mesh=scatter(site,'Air around the light',new T.PlaneGeometry(),m,pins,{far,cast:false,receive:false})
  mesh.renderOrder=4
}
