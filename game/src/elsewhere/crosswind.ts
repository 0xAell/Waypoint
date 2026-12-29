import * as T from 'three'
import type {Site} from './site'

/** Five finite samples along the line of sight. Opaque objects occlude
 * each sample in the regular depth pass. The noise advects in street
 * coordinates, so the coach drives through the cloud and the same wind
 * crosses a wing mirror and a passenger window. */
export function crosswind(site:Site,scene:T.Scene){
  const sphere=new T.SphereGeometry(1,30,16)
  const g=new T.InstancedBufferGeometry()
  g.setAttribute('position',sphere.attributes.position)
  g.setIndex(sphere.index)
  g.setAttribute('bank',new T.InstancedBufferAttribute(new Float32Array([
    16.91,.747,1.32, 8.06,.659,2.14, 4.21,.651,3.21,
    2.15,.677,4.61, .523,.794,7.13,
  ]),3))
  g.instanceCount=5
  const m=site.material(new T.ShaderMaterial({
    uniforms:site.u,
    transparent:true,depthWrite:false,side:T.BackSide,
    vertexShader:/*glsl*/`
      attribute vec3 bank;
      uniform float cloud,seconds;
      varying vec3 street;
      varying float thickness;
      void main(){
        float gap=(1.-cloud)*(1.-cloud);
        float reach=bank.x+gap*(21.+.79*bank.x);
        float t=dot(position,vec3(7.,5.1,6.26));
        float shiver=sin(t+bank.x+seconds*.71)*cos(t*.79+position.x*7.51);
        street=cameraPosition+position*reach*(1.+.183*shiver);
        thickness=bank.y*pow(cloud,bank.z);
        gl_Position=projectionMatrix*viewMatrix*vec4(street,1.);
      }
    `,
    fragmentShader:/*glsl*/`
      uniform sampler2D field;
      uniform vec3 fogTone,glowTint,solar,focus;
      uniform vec4 cabin;
      uniform float seconds,cloud;
      varying vec3 street;
      varying float thickness;
      vec3 local(vec3 w){
        return vec3(dot(w.xz,vec2(cabin.z,-cabin.w)),w.y,dot(w.xz,cabin.wz));
      }
      float clearance(vec3 p){
        return length(max(vec3(0.),abs(p)-vec3(1.51,2.08,6.45)));
      }
      void main(){
        vec3 dir=normalize(street-cameraPosition);
        vec3 ray=local(dir);
        vec3 eye=local(cameraPosition-focus)-vec3(0.,1.94,0.);
        vec3 p=local(street-focus)-vec3(0.,1.94,0.);
        float outside=smoothstep(.07,1.17,clearance(p));
        // Little air between a chase camera and the rear of the coach.
        // Attenuate gradually at the edges rather than outlining the roof.
        float gap=clearance(eye);
        float along=-dot(ray.xy,eye.xy)/max(.001,dot(ray.xy,ray.xy));
        float axle=clamp(eye.z+ray.z*along,-5.76,5.76);
        float nearest=max(0.,dot(vec3(0.,0.,axle)-eye,ray));
        vec3 edge=abs(eye+ray*nearest)-vec3(1.116,1.462,5.84);
        float across=length(max(edge,vec3(0.)));
        float cover=smoothstep(.86,2.89,gap)*(1.-smoothstep(.079,.657,across));
        // Keep the driver's sight line to a close stop light open.
        float road=1.-smoothstep(.24,.83,max(abs(ray.x)*1.54,abs(ray.y)*1.71));
        road*=(1.-smoothstep(.77,3.04,gap)*.56)*smoothstep(-.23,-.044,ray.y);
        vec2 uv=street.xz*vec2(.046,.051)+street.y*vec2(.062,-.039);
        vec2 drift=seconds*vec2(.047,-.019);
        vec4 mass=texture2D(field,uv+drift);
        vec4 eddy=texture2D(field,uv*2.29+mass.xy*.048+drift*2.17);
        float body=dot(mass.rgb,vec3(.42,.17,.041))+dot(eddy.rgb,vec3(.216,.11,.034));
        float vapour=smoothstep(.16,.81,body);
        float ground=smoothstep(-.08,1.03,street.y-focus.y);
        float fade=outside*ground*(1.-cover*.98)*(1.-road*.79);
        float alpha=min(.947,thickness*fade*(.751+.479*vapour));
        float flare=pow(max(dot(dir,solar),0.),7.);
        vec3 color=fogTone*(.691+.587*vapour)+glowTint*flare*(.047+.12*body);
        gl_FragColor=vec4(color,alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  }))
  const mist=new T.Mesh(g,m)
  mist.name='Crosswind'
  mist.visible=false
  mist.frustumCulled=false
  mist.renderOrder=-2
  scene.add(mist)
  site.move.push(()=>{mist.visible=site.u.cloud.value>.008})
  site.cleanup.push(()=>{
    mist.removeFromParent()
    g.dispose()
  })
}
