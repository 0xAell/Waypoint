import * as T from 'three';
import { Rng } from './math';

// One seamless tile shared by the painted parts of the world. Generate the
// fibres once. Each part uses its original coordinates, so the finish moves
// with doors, luggage and the passengers. Mipmaps suppress sparkle in motion.
function pigment() {
  const rng = new Rng(19013);
  const w = 256;
  const speckle = new Uint8Array(w * w);
  const dy = new Float32Array(w * w);
  for (let i = 0; i < w * w; i++) dy[i] = rng.next() - 0.5;
  const at = (x: number, y: number) => dy[(y & 255) * w + (x & 255)];
  for (let y = 0; y < w; y++)
    for (let x = 0; x < w; x++) {
      const f = at(x, y),
        g = at(x - 1, y) + at(x + 1, y) + at(x - 2, y) + at(x + 2, y);
      const h = at(x, y - 1) + at(x, y + 1);
      const i = at(x + 3, y) + at(x - 3, y) + at(x, y - 2) + at(x, y + 2);
      speckle[y * w + x] = Math.min(255, Math.max(0, 128 + f * 126 + g * 32 + h * 37 + i * 13));
    }
  const tile = new T.DataTexture(speckle, w, w, T.RedFormat);
  tile.wrapS = tile.wrapT = T.RepeatWrapping;
  tile.generateMipmaps = true;
  tile.minFilter = T.LinearMipmapLinearFilter;
  tile.magFilter = T.LinearFilter;
  tile.needsUpdate = true;
  return tile;
}
let tile: T.DataTexture | undefined;

/** Approximate a pair of broad headlight reflectors, in square metres.
 * Close up, preserve the colours of faces, paint and road markings. Only
 * the coach uses spotlights. The other lights retain their usual falloff. */
export function lampSpread(area: number) {
  return T.ShaderChunk.lights_pars_begin.replace(
    'getDistanceAttenuation( lightDistance, spotLight.distance,',
    `getDistanceAttenuation( sqrt(lightDistance*lightDistance + ${area.toFixed(1)}), spotLight.distance,`,
  );
}

// Steel plates, utility covers and asphalt all receive the same beam.
// Preserve the peak hue at grazing angles. Without the shared response a
// brief glimpse of bare plate could wash out the entire bumper camera.
export function roadLight(source: string) {
  return source.replace('#include <lights_pars_begin>', lampSpread(92))
    .replace('#include <aomap_fragment>', `
      #include <aomap_fragment>
      vec3 gleam = reflectedLight.directSpecular;
      reflectedLight.directSpecular /= 1. + max(max(gleam.r,gleam.g),gleam.b) * 1.44;
    `);
}

export function painted(mat: T.MeshLambertMaterial | T.MeshStandardMaterial, spread = 324) {
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.paintTile = { value: (tile ??= pigment()) };
    shader.vertexShader =
      'varying vec2 vBrush;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      vBrush = vec2(position.x + position.z*.875, position.y + position.z*.68 - position.x*.364);
      #include <begin_vertex>`,
      );
    shader.fragmentShader =
      'varying vec2 vBrush; uniform sampler2D paintTile;\n' +
      shader.fragmentShader.replace('#include <lights_pars_begin>', lampSpread(spread)).replace(
        '#include <opaque_fragment>',
        `
      float fibre=texture2D(paintTile,vBrush*vec2(1.04,1.63)).r-.5;
      float daub=texture2D(paintTile,vec2(vBrush.y,-vBrush.x)*vec2(.214,.108)).r-.5;
      float film=1.0+fibre*.224+daub*.132;
      outgoingLight*=film;
      vec3 eyes=normalize(vViewPosition);
      float fold=clamp(1.-dot(normal,eyes),0.,1.);
      // Diffuse glints at grazing angles, with a cooler edge on shadow.
      vec3 edge=vec3(.008,.012,.019)+sqrt(max(outgoingLight,0.))*vec3(.068,.084,.116);
      outgoingLight+=edge*fold*fold*(1.0+fibre*.19);
      #include <opaque_fragment>`,
      );
  };
  mat.customProgramCacheKey = () => 'waypoint-pigment-2-' + spread;
}
