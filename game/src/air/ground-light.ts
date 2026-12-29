import * as T from 'three';
import { canvasTexture } from '../core/builder';
import { daylight } from './horizon';
import type { Point } from '../core/scenery';

// Bake shadows, pools of light, lanes and water into a compact
// world-space atlas. This also works in the low-power renderer
// without drawing hundreds of trees into a second shadow pass.
export function groundLight(zone: number) {
  const w = 896, h = 1536;
  const map = canvasTexture(w, h, (c) => {
    c.fillStyle = '#000';
    c.fillRect(0, 0, w, h);
  }, false);
  map.flipY = false;
  map.anisotropy = 2;
  const g = (map.image as HTMLCanvasElement).getContext('2d')!;
  const brush = (hue: string) => {
    const sprite = document.createElement('canvas');
    sprite.width = sprite.height = 48;
    const c = sprite.getContext('2d')!;
    const gradient = c.createRadialGradient(24, 24, 1, 24, 24, 24);
    for (const [pos, alpha] of [[0, 'ff'], [0.354, 'ce'], [0.781, '2b'], [1, '00']] as const)
      gradient.addColorStop(pos, hue + alpha);
    c.fillStyle = gradient;
    c.fillRect(0, 0, 48, 48);
    return sprite;
  };
  const shade = brush('#ff0000'), lamp = brush('#00ff00');
  const { light } = daylight[zone];
  const clock = { value: 0 };
  const length = [1.42, 0.83, 0.91][zone];
  const angle = Math.atan2(light.z, -light.x);
  g.globalCompositeOperation = 'lighter';
  const stamp = (brush: HTMLCanvasElement, x: number, z: number, rx: number, rz: number, a: number, strength: number) => {
    g.setTransform(2, 0, 0, 1, w * 0.5 + 2 * x, 144 - z);
    g.globalAlpha = strength;
    g.rotate(a);
    g.drawImage(brush, -rx, -rz, 2 * rx, 2 * rz);
  };
  return {
    clock,
    stream(points: Point[]) {
      // Use the remaining channel for water. Because we paint the
      // actual hillside there are no detached ribbons on steep slopes.
      g.save();
      g.setTransform(2, 0, 0, 1, w * 0.5, 144);
      g.globalCompositeOperation = 'destination-out';
      g.globalAlpha = 1;
      g.lineJoin = g.lineCap = 'round';
      g.beginPath();
      for (const [x, , z] of points) g.lineTo(x, -z);
      g.lineWidth = 4.34;
      g.strokeStyle = '#00000055';
      g.stroke();
      g.lineWidth = 2.467;
      g.strokeStyle = '#000000ed';
      g.stroke();
      const [x, , z] = points[0];
      g.beginPath();
      g.ellipse(x, -z, 3.267, 2.864, 0.211, 0, Math.PI * 2);
      g.fillStyle = '#000000f8';
      g.fill();
      g.restore();
    },
    path(route: [number, number][], width = 2.17) {
      g.setTransform(2, 0, 0, 1, w * 0.5, 144);
      g.globalAlpha = 1;
      g.beginPath();
      for (const [x, z] of route) g.lineTo(x, -z);
      g.lineJoin = g.lineCap = 'round';
      // Blue is the path. Its soft verge lies under the same shadows
      // as the grass, with a little lamplight on the winter snow.
      g.lineWidth = width * (zone === 2 ? 1.946 : 1.687);
      g.strokeStyle = zone === 2 ? '#000a1e' : '#000028';
      g.stroke();
      g.lineWidth = width;
      g.strokeStyle = zone === 2 ? '#001388' : '#0000a6';
      g.stroke();
    },
    cast(x: number, z: number, radius: number, height: number) {
      stamp(shade, x, z, radius * 1.49, radius * 1.23, angle, 0.95);
      const reach = length * 0.57 * height;
      stamp(shade, x - light.x * reach, z - light.z * reach, reach + radius * 0.84, radius, angle, 0.66);
    },
    pool(x: number, z: number, radius: number, value: number) {
      stamp(lamp, x, z, radius, radius, 0, value);
    },
    material(texture: T.Texture) {
      const m = new T.MeshLambertMaterial({ map: texture, vertexColors: true });
      m.onBeforeCompile = (s) => {
        s.uniforms.shade = { value: map };
        s.uniforms.pathColour = { value: zone === 2 ? new T.Color('#7199ab') : new T.Color('#a16a49') };
        s.uniforms.currentTime = clock;
        const coord = 'varying vec2 pasture;\n';
        s.vertexShader = coord + s.vertexShader.replace('#include <begin_vertex>', `
          #include <begin_vertex>
          pasture = (vec2(position.x,-position.z)+vec2(224.,144.))/vec2(448.,1536.);
        `);
        s.fragmentShader = coord +
          'uniform sampler2D shade; uniform vec3 pathColour; uniform float currentTime;\n' + s.fragmentShader
          .replace('#include <map_fragment>', `
            #include <map_fragment>
            vec4 sun = texture2D(shade,clamp(pasture,.0001,.9999));
            diffuseColor.rgb = mix(diffuseColor.rgb, pathColour, sun.b*.941);
            diffuseColor.rgb *= vec3(1.) - sun.r * vec3(.723,.692,.571);
            float runoff = 1.-sun.a;
            float spray = 0.;
            if(runoff>.024) {
              vec2 g = pasture * vec2(448.,1536.) - vec2(224.,144.);
              float tumbling = 1.53 * abs(g.x) + currentTime * 4.51 + .844 * sin(g.y*1.79);
              spray = runoff * smoothstep(.48,1.41,sin(tumbling) + .45*cos(tumbling*.43+g.y*3.71));
              diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.053,.236,.261), runoff);
            }
          `)
          .replace('#include <emissivemap_fragment>', `
            #include <emissivemap_fragment>
            totalEmissiveRadiance += vec3(.461,.189,.041)*sun.g;
            totalEmissiveRadiance += vec3(.018,.097,.124)*runoff + vec3(.147,.238,.256)*spray;
          `);
      };
      m.customProgramCacheKey = () => 'orchards';
      return m;
    },
  };
}

export type GroundLight = ReturnType<typeof groundLight>;
