import { SkinnedMesh, Vector3 } from 'three';
import { wardrobe } from '../../../passengers/sculpt';
import type { Figure } from '../../../passengers/figure';
import type { World } from '../world';
import { bulbY, lighting, top } from './iron';
import { origin, radius, reach, surfaceY } from './veranda';

// Two people, one swatch. Keep the pools beneath the line of bulbs in
// world space in both the direct and reflected view. No scene-wide lights
// or extra shadow maps for an effect confined to a few metres of the ice.
export function glow(w: World) {
  const material = w.site.material(wardrobe());
  const weave = material.onBeforeCompile;
  const dim = { value: 1 };
  w.play(clock => {
    dim.value = lighting(clock);
  });
  material.customProgramCacheKey = () => 'waypoint-skates-v1';
  material.onBeforeCompile = (shader, renderer) => {
    weave.call(material, shader, renderer);
    shader.uniforms.garden = { value: new Vector3(origin.x, surfaceY, origin.z) };
    shader.uniforms.candle = dim;
    shader.fragmentShader =
      /*glsl*/ `
       uniform vec3 garden;
       uniform float candle;
       vec3 brassLight(vec3 toLamp,vec3 n,vec3 eye,vec3 dye,float wrap){
          float range=dot(toLamp,toLamp);
          vec3 L=toLamp*inversesqrt(range);
          float diffuse=max(0.,(dot(n,L)+wrap)/(1.+wrap));
          float coat=pow(max(0.,dot(n,normalize(eye+L))),26.);
          return (dye*diffuse+coat*.099)/(1.+.097*range);
       }
    ` +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        /*glsl*/ `
       {
         vec3 p=(cameraPosition-garden)-(vec4(vViewPosition,0.)*viewMatrix).xyz;
         vec3 N=inverseTransformDirection(normal,viewMatrix);
         vec3 eye=inverseTransformDirection(normalize(vViewPosition),viewMatrix);
         float falloff=clamp(-vFinish.y,0.,1.);
         float wrap=.32+.34*falloff;
         vec3 base=diffuseColor.rgb;
         // Cool reflected light and the soft edge of a coat caught
         // against the opposite row of lamps.
         float frost=pow(clamp(1.-dot(N,eye),0.,1.),3.);
         vec3 fill=vec3(.138,.165,.234)*base*(.95-.63*N.y);
         fill+=vec3(.23,.195,.141)*frost*(.101+sqrt(base));
         vec3 amber=vec3(0.);
         const float width=${reach.toFixed(3)},depth=${radius.toFixed(3)};
         float sag=${(top - 1.17).toFixed(3)}+1.17*p.z*p.z/(width*width);
         for(int i=0;i<2;i++){
           float s=i==0?-1.:1.;
           vec3 wire=vec3(s*depth,sag,p.z);
           vec3 hood=vec3(s*depth,${bulbY.toFixed(3)},width*(p.z<0.?-1.:1.));
           amber+=brassLight(wire-p,N,eye,base,wrap)*.812;
           amber+=brassLight(hood-p,N,eye,base,wrap)*.916;
         }
         // The diagonal wire crosses both lanes.
         vec2 seam=normalize(vec2(depth,width));
         vec2 foot=dot(p.xz,seam)*seam;
         vec3 high=vec3(foot.x,${(top - 0.966).toFixed(3)},foot.y);
         amber+=brassLight(high-p,N,eye,base,wrap)*.473;
         outgoingLight+=fill+vec3(.872,.607,.399)*candle*amber;
       }
       #include <opaque_fragment>
    `,
      );
  };
  return (f: Figure) =>
    f.root.traverse(o => {
      if (o instanceof SkinnedMesh) o.material = material;
    });
}
