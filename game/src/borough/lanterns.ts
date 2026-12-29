import * as T from 'three'
import type {Entry} from './addresses'
import {sconce} from './portico'
import {finishes} from './finishes'

export type Dusk={value:number}

// Preserve the host engine's cloth fibre or paint finish. Calculate the
// nearest wall light at the same position as its fitting, and use a soft
// rectangular light source for the broad window immediately behind a guest.
export function streetLight<M extends T.MeshPhongMaterial|T.MeshLambertMaterial>(
  source:M,e:Entry,dusk:Dusk,bits=0,face=new T.Vector4()
){
  const material=source.clone() as M
  const figure=source instanceof T.MeshPhongMaterial
  const lamp=figure?undefined:sconce(e,bits)
  const color=finishes(e).warmth
  face.set(e.x,e.y,e.z,lamp?.x??0)
  const beam=new T.Vector4(e.nx,e.nz,lamp?.y??0,lamp?.z??0)
  const fill=new T.Color(.748,.909,1.08).lerp(new T.Color(1.,.673,.384),color)
  material.onBeforeCompile=(shader,renderer)=>{
    source.onBeforeCompile(shader,renderer)
    shader.uniforms.shopDusk=dusk
    shader.uniforms.windowGain={value:figure?.733:.432}
    shader.uniforms.entrance={value:face}
    shader.uniforms.entranceAxis={value:beam}
    shader.uniforms.windowFill={value:fill}
    shader.vertexShader='varying vec3 facadePoint;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      facadePoint=(modelMatrix*vec4(transformed,1.)).xyz;
      #include <project_vertex>`)
    shader.fragmentShader=`varying vec3 facadePoint;
      uniform vec4 entrance,entranceAxis;
      uniform float shopDusk,windowGain;
      uniform vec3 windowFill;
      `+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 facing=vec3(entranceAxis.x,0.,entranceAxis.y);
      vec3 across=vec3(facing.z,0.,-facing.x);
      vec3 delta=facadePoint-entrance.xyz;
      float side=dot(delta,across);
      float reach=dot(delta,facing);
      float booth=clamp(1.-.171*reach*reach,.14,1.);
      vec3 bounce=mat3(viewMatrix)*normalize(-facing+vec3(0.,.39,0.));
      float screenLight=clamp(.36+.64*dot(normal,bounce),0.,1.);
      float edgeLight=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
      float evening=(.087+.913*shopDusk)*windowGain;
      float fillFall=booth*(1.-smoothstep(1.97,3.16,delta.y));
      vec3 paintGlow=windowFill*(.154+.836*screenLight+.279*edgeLight*edgeLight)*fillFall;
      vec3 streetBounce=vec3(.228,.241,.266)*(.817+.183*dot(normal,mat3(viewMatrix)*vec3(0.,1.,0.)));
      outgoingLight+=diffuseColor.rgb*(paintGlow+streetBounce)*evening;
      outgoingLight+=sqrt(max(diffuseColor.rgb,0.))*windowFill*evening*.146*edgeLight*edgeLight;
      if(entrance.w>0.){
        vec3 toward=across*(sign(side)*entrance.w)+facing*entranceAxis.w+vec3(0.,entranceAxis.z,0.)-delta;
        float r2=dot(toward,toward);
        vec3 L=mat3(viewMatrix)*(toward*inversesqrt(.002+r2));
        float direct=max(0.,.183+.817*dot(L,normal));
        float power=(.181+.428*shopDusk)*direct/(.131+r2);
        float gleam=pow(max(0.,dot(normal,normalize(L+normalize(vViewPosition)))),26.);
        outgoingLight+=vec3(1.,.738,.413)*(diffuseColor.rgb+.316*gleam)*power;
      }
      #include <opaque_fragment>`)
  }
  material.customProgramCacheKey=()=>figure?'shopper-window-1':'street-finish-1'
  return material
}
