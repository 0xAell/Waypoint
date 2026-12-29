import * as T from 'three'
import {Builder} from '../core/builder'
import {Rng} from '../core/math'
import {elevation,FIFTH,half,MADISON} from '../manhattan/line'
import {pin,scatter,type Pin} from './props'
import type {Site} from './site'

function maple(){
  const g=new T.Shape()
  g.moveTo(-.04,-.92)
  for(const [x,y] of [[.04,-.88],[.081,-.48],[.65,-.5],[.48,-.23],[.96,.051],
    [.714,.13],[.77,.48],[.32,.34],[.39,.78],[.226,.663],[0,1.04],[-.23,.61],
    [-.42,.78],[-.29,.32],[-.81,.51],[-.76,.104],[-1,.03],[-.53,-.22],[-.63,-.5],[-.071,-.42]])g.lineTo(x,y)
  g.closePath()
  return new T.ShapeGeometry(g)
}

function grate(site:Site,spots:Pin[]){
  const b=new Builder('indexed')
  b.box(1.23,.019,1.23,0x2d2923,[0,.016,0])
  for(const side of [-1,1]){
    b.box(.067,.031,1.31,0x665b4a,[side*.61,.021,0])
    b.box(1.17,.031,.068,0x665b4a,[0,.021,side*.61])
    for(let j=0;j<13;j++){
      b.box(.043,.017,.317,0x665745,[j*.084-.504,.038,side*.39])
    }
  }
  const frames=spots.map(p=>{
    const {elements:m}=p.matrix
    const x=m[12],z=m[14]
    const q=pin(x,m[13],z,0,1,undefined,p.box)
    q.matrix.multiply(new T.Matrix4().makeRotationX(Math.atan2(elevation(z-1)-elevation(z+1),2)))
    return q
  })
  scatter(site,'Cast iron grates',b,site.paint,frames,{far:66})
}

export function litter(site:Site,timber:Pin[],grove:Pin[]){
  grate(site,timber)
  const air:Pin[]=[],gutters:Pin[]=[]
  const rng=new Rng(249732)
  const paint=()=>new T.Color(rng.pick([0xf59525,0xf8bd45,0xa44e1c,0xd39a31,0x9b5520,0xc45721]))
  for(const tree of [...timber,...grove]){
    const e=tree.matrix.elements
    const x=e[12],z=e[14]
    if(x<-37)continue
    const height=e[5]*6
    for(let j=0;j<11;j++){
      air.push(pin(x+rng.range(-2.32,2.32),e[13],z+rng.range(-2.6,2.6),
        0,[rng.range(.047,.113),height*rng.range(.77,1.25),1],paint(),tree.box))
    }
    if(x<-12.31)continue
    const center=x<78?FIFTH:MADISON
    for(let j=0;j<39;j++){
      const side=j<26
      const u=side?x+rng.range(-1.86,1.86):center+Math.sign(x-center)*(half(center)-rng.range(.08,.54))
      const v=z+rng.range(-4.2,4.2)
      if(Math.abs(u-x)+Math.abs(v-z)<1.01)continue
      gutters.push(pin(u,elevation(v)+(side?.183:.034),v,rng.range(0,6.28),rng.range(.046,.126),paint()))
    }
  }
  const onGround=maple().rotateX(-Math.PI*.5)
  scatter(site,'Gutter leaves',onGround,new T.MeshLambertMaterial({side:T.DoubleSide}),gutters,{far:53})
  const mat=new T.ShaderMaterial({
    uniforms:site.u,side:T.DoubleSide,
    vertexShader:/*glsl*/`
      varying vec3 tone;
      uniform float seconds,storm,dark;
      uniform vec4 cabin;
      void main(){
        vec3 p=instanceMatrix[3].xyz;
        float toss=p.x*3.216+p.z*4.312;
        float t=seconds*.213+toss;
        float f=fract(t),swirl=seconds*3.17+toss;
        p.x+=2.13*f+.91*cos(swirl*.67)+1.41*storm*f;
        p.z+=1.47*f+.74*sin(swirl*.79);
        p.y+=instanceMatrix[1].y*(1.-f)+.19*sin(swirl*1.54);
        vec2 relative=p.xz-cabin.xy;
        vec2 distanceFromBus=abs(vec2(dot(relative,vec2(cabin.z,-cabin.w)),dot(relative,cabin.wz)));
        float safe=smoothstep(1.56,1.93,distanceFromBus.x)+smoothstep(6.1,6.57,distanceFromBus.y);
        float size=instanceMatrix[0].x*min(1.,safe)*smoothstep(.0,.17,f)*(1.-smoothstep(.91,1.,f));
        vec2 point=mat2(cos(swirl),sin(swirl),-sin(swirl),cos(swirl))*position.xy;
        p+=size*vec3(point.x,point.y*sin(t*9.),point.y*cos(t*9.));
        tone=instanceColor*(.76+.57*sin(swirl))*(1.-.69*dark);
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }
    `,
    fragmentShader:/*glsl*/`
      varying vec3 tone;
      void main(){
        gl_FragColor=vec4(tone,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })
  const drift=scatter(site,'Falling leaves',maple(),mat,air,{far:73,receive:false})
  site.move.push(()=>{drift.visible=!site.reduced&&drift.count>0})
}
