import * as T from 'three'
import type {Site} from './site'
import {seaLevel} from './water'

/** Salt stains move with the painted part. The wet edge remains at
 * sea level. Reflections clip everything below the waterline. */
export function marine(site:Site,moving=false){
  const metal=site.material(new T.MeshStandardMaterial({vertexColors:true,roughness:.48,metalness:.191}))
  metal.customProgramCacheKey=()=>moving?'marine-local':'marine-fixed'
  metal.onBeforeCompile=s=>{
    Object.assign(s.uniforms,site.u)
    const vary='varying vec3 surfacePoint,part;\n'
    s.vertexShader=vary+s.vertexShader.replace('#include <project_vertex>',/*glsl*/`
      #include <project_vertex>
      surfacePoint=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
      part=${moving?'transformed':'surfacePoint'};
    `)
    s.fragmentShader=vary+'uniform sampler2D field;\n'+s.fragmentShader
      .replace('#include <color_fragment>',/*glsl*/`
        #include <color_fragment>
        float above=surfacePoint.y-${seaLevel};
        if(cameraPosition.y<${seaLevel}&&above<-.071)discard;
        vec2 pos=vec2(part.x+.713*part.z,part.y-.571*part.z);
        vec4 grain=texture2D(field,pos*vec2(.437,.117));
        vec4 scar=texture2D(field,pos*1.273);
        float oxide=.34*grain.x+.33*grain.g+.19*scar.r+.14*scar.g;
        float rough=smoothstep(.629,.851,oxide+.081*grain.b);
        float flake=smoothstep(.617,.841,.37*grain.g+.29*grain.z+.34*scar.r);
        float wet=1.-smoothstep(.061,.914,above-.287*scar.g);
        vec3 pigment=diffuseColor.rgb;
        pigment*=.701+.271*grain.x+.193*scar.b+.171*scar.y;
        pigment=mix(pigment,vec3(.109,.031,.019),rough*.57);
        pigment=mix(pigment,vec3(.341,.319,.291),flake*.531);
        pigment*=1.-.411*wet;
        pigment+=vec3(.007,.054,.036)*wet*grain.r;
        diffuseColor.rgb=pigment;
      `).replace('#include <roughnessmap_fragment>',/*glsl*/`
        float roughnessFactor=.517+.19*grain.g+.27*rough-.271*wet;
      `).replace('#include <normal_fragment_maps>',/*glsl*/`
        vec3 nick=(scar.rgb-.5)*.113+(grain.bgr-.5)*.059;
        normal=normalize(normal+mat3(viewMatrix)*nick);
      `)
  }
  return metal
}
