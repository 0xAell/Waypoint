import * as T from 'three'
import type {Site} from './site'

/** Integrate sunlight in the air between the eye and the far curb.
 * Each survey ray reuses the duty's sun depth map, so a passing coach,
 * a row of leaves and a train above the avenue all break up the light.
 * The intervals are depth-tested by the camera like ordinary scenery. */
export function shaftMesh(u:Record<string,T.IUniform>,strength:number){
  const plane=new T.PlaneGeometry(2,2,92,52)
  const grid=new T.InstancedBufferGeometry()
  grid.setIndex(plane.index)
  grid.setAttribute('position',plane.attributes.position)
  const slices=new Float32Array([35,62,20,35,11,20,4.9,11])
  grid.setAttribute('interval',new T.InstancedBufferAttribute(slices,2))
  grid.instanceCount=slices.length/2
  const material=new T.ShaderMaterial({
    uniforms:{...T.UniformsUtils.clone(T.UniformsLib.lights),...u,strength:{value:strength}},
    lights:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:/*glsl*/`
      attribute vec2 interval;
      uniform sampler2D field;
      uniform vec3 solar,focus;
      uniform float dark,storm,seconds,cloud,strength;
      varying float radiant;
      #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0 && defined(SHADOWMAP_TYPE_PCF)
        #define SURVEY_SUN
        uniform mat4 directionalShadowMatrix[NUM_DIR_LIGHT_SHADOWS];
        uniform sampler2DShadow directionalShadowMap[NUM_DIR_LIGHT_SHADOWS];
      #endif

      void main(){
        vec2 screen=position.xy+projectionMatrix[2].xy;
        vec2 scale=vec2(projectionMatrix[0][0],projectionMatrix[1][1]);
        vec3 view=normalize(vec3(screen/scale,-1.));
        float radius=.5*(interval.x+interval.y);
        gl_Position=projectionMatrix*vec4(view*radius,1.);
        radiant=0.;
        #ifdef SURVEY_SUN
          vec3 d=transpose(mat3(viewMatrix))*view;
          vec3 origin=(directionalShadowMatrix[0]*vec4(cameraPosition,1.)).xyz;
          vec3 stride=mat3(directionalShadowMatrix[0])*d;
          vec2 advection=vec2(seconds*.00164,seconds*.00094);
          vec2 fall=solar.xz/max(.127,solar.y);
          float stepLength=(interval.y-interval.x)*.125;
          float depth=interval.x+stepLength*.5;
          float beam=0.;
          for(int i=0;i<8;i++){
            vec3 q=origin+stride*depth;
            float edge=min(min(q.x,1.-q.x),min(q.y,1.-q.y));
            float lit=texture(directionalShadowMap[0],q-vec3(0.,0.,.00059));
            lit*=smoothstep(.0,.092,edge);
            vec3 world=cameraPosition+depth*d;
            float h=world.y-focus.y;
            vec2 weather=(world.xz-world.y*fall)*.0047;
            vec4 air=textureLod(field,weather+advection,1.5);
            float opening=smoothstep(.389,.593,dot(air.xyz,vec3(.43,.36,.21)));
            float vertical=smoothstep(-.8,1.84,h)*(1.-smoothstep(11.,39.,h));
            float weight=.11+1.24*opening;
            weight*=1.-smoothstep(35.,63.,depth);
            beam+=lit*weight*vertical;
            depth+=stepLength;
          }
          float towards=max(0.,dot(d,solar));
          float phase=.26+.71*pow(towards,5.)+1.57*pow(towards,32.);
          float amount=strength*(1.-cloud)*(.94+.12*storm)*(1.-.89*dark);
          radiant=beam*stepLength*(.00372*amount)*phase;
        #endif
      }
    `,
    fragmentShader:/*glsl*/`
      uniform vec3 glowTint;
      varying float radiant;
      void main(){
        gl_FragColor=vec4(glowTint,radiant);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })
  const air=new T.Mesh(grid,material)
  air.name='Light through branches'
  air.frustumCulled=false
  air.receiveShadow=true
  air.renderOrder=-1
  return air
}
export function scattering(site:Site){
  const air=shaftMesh(site.u,{past:1.1,future:.736,alpine:1,ember:.94,tide:.79}[site.place])
  site.root.add(air)
  const enabled=()=>!site.small&&site.u.cloud.value<.97
  site.move.push(()=>{air.visible=enabled()})
  site.prepare.push((renderer,_camera,eco)=>{
    air.visible=enabled()&&!eco&&renderer.shadowMap.enabled
  })
}
