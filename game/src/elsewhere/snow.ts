import * as T from 'three'
import {Rng} from '../core/math'
import type {Site} from './site'

/** World-space flurries. Camera translation does not drag the weather
 * along. The swept cabin footprint stays dry in all four coach views. */
export function flurries(site:Site){
  const n=site.mode===1?10900:7270
  const seed=new Rng(456929)
  const data=new Float32Array(n*3),swirl=new Float32Array(n*3)
  for(let i=0;i<n;i++){
    data.set([seed.range(0,56),seed.range(0,21),seed.range(0,56)],i*3)
    swirl.set([seed.range(-1,1),seed.range(-1,1),seed.range(0,6.28)],i*3)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(data,3))
  geo.setAttribute('swirl',new T.BufferAttribute(swirl,3))
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:site.u,
    vertexShader:/*glsl*/`
      uniform vec3 focus;
      uniform vec4 cabin;
      uniform float seconds,storm,dark;
      attribute vec3 swirl;
      varying float alpha;
      varying vec3 tint;
      void main(){
        vec3 size=vec3(56.,21.,56.);
        float t=seconds;
        float phase=t*(1.37+.77*swirl.y)+swirl.z;
        float gust=.74+.26*sin(t*.33+position.z*.12);
        vec3 p=position;
        p.x+=t*(1.02+.23*swirl.x+storm*1.47)+1.42*sin(t*.56+position.y)+.4*cos(phase);
        p.z+=t*(.24+.49*swirl.y)+.34*sin(phase*1.3);
        p.y+=t*(-1.31-.51*swirl.y)+.27*cos(phase*.72);
        vec3 center=focus+vec3(0.,7.,0.);
        p=center+mod(p-center+.5*size,size)-.5*size;
        vec2 b=p.xz-cabin.xy;
        vec2 q=vec2(dot(b,vec2(cabin.z,-cabin.w)),dot(b,cabin.wz));
        float distanceToRoof=p.y-focus.y;
        float inCoach=step(abs(q.x),1.393)*step(abs(q.y),5.94)*step(distanceToRoof,3.49);
        float d=length(cameraPosition-p);
        vec4 view=viewMatrix*vec4(p,1.);
        vec2 beam=vec2(1.-smoothstep(1.1,4.4,abs(q.x)),1.-smoothstep(3.1,14.,abs(q.y+12.)));
        float light=beam.x*beam.y*(1.-smoothstep(1.,3.,distanceToRoof));
        tint=vec3(.85,.937,1.)*(1.24-.89*dark)+vec3(.96,.82,.58)*light;
        alpha=(1.-inCoach)*smoothstep(.43,2.9,d)*(1.-smoothstep(14.,27.,d));
        alpha*=smoothstep(-.13,.38,distanceToRoof)*(.46+.19*swirl.x+.14*gust);
        alpha*=1.-smoothstep(13.,17.,distanceToRoof);
        gl_Position=projectionMatrix*view;
        gl_PointSize=clamp(.91+(9.+swirl.x*5.9)/max(d,.1),1.,5.3);
      }
    `,
    fragmentShader:/*glsl*/`
      varying float alpha;
      varying vec3 tint;
      void main(){
        vec2 p=gl_PointCoord*2.-1.;
        float q=1.-smoothstep(.04,1.,dot(p,p));
        gl_FragColor=vec4(tint,q*alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })
  const cloud=new T.Points(geo,material)
  cloud.name='Lake effect snow'
  cloud.frustumCulled=false
  site.root.add(cloud)
  site.move.push(()=>{
    cloud.visible=!site.reduced
    geo.setDrawRange(0,site.small?Math.floor(n*.47):n)
  })
}
