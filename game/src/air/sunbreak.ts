import * as T from 'three';
import { smooth } from '../core/math';
import { seaLevel } from './survey';

// Four openings in the trailing edge of the shower. Their sunward
// paths cross the gaps between headlands. The sea uses the same spots
// as the scatter in the air, so the patches of light stay put in a bank.
export function sunbreak(field: T.Texture, sun: T.Vector3) {
  const pools = { value: [
    new T.Vector4(48, -539, 23.1, 0.763),
    new T.Vector4(25, -667, 22.96, 0.929),
    new T.Vector4(-14, -773, 15.65, 0.694),
    new T.Vector4(47, -873, 18.76, 1),
  ] };
  const across = new T.Vector3(-sun.z, 0, sun.x).normalize();
  const points: number[] = [], paint: number[] = [], index: number[] = [];
  for (const [i, { x, y: z, z: width, w: gain }] of pools.value.entries()) {
    const k = points.length / 3;
    for (const v of [0, 1]) for (const u of [-1, 1]) {
      const p = new T.Vector3(x, seaLevel, z).addScaledVector(sun, 692 * v).addScaledVector(across, u * width);
      points.push(p.x, p.y, p.z);
      paint.push(u, v, i * 0.3967, gain);
    }
    index.push(k, k + 1, k + 2, k + 2, k + 1, k + 3);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  g.setAttribute('brush', new T.Float32BufferAttribute(paint, 4));
  g.setIndex(index);
  const shine = { value: 0 }, clock = { value: 0 };
  const mesh = new T.Mesh(g, new T.ShaderMaterial({
    uniforms: { shine, clock, field: { value: field } },
    depthWrite: false,
    transparent: true,
    side: T.DoubleSide,
    forceSinglePass: true,
    blending: T.AdditiveBlending,
    vertexShader: `
      attribute vec4 brush;
      varying vec4 slip;
      varying float depth;
      void main() {
        slip = brush;
        vec4 p = modelViewMatrix*vec4(position,1.);
        depth = -p.z;
        gl_Position = projectionMatrix*p;
      }`,
    fragmentShader: `
      uniform sampler2D field;
      uniform float shine, clock;
      varying vec4 slip;
      varying float depth;
      void main() {
        float x = slip.x, v = slip.y;
        vec2 p = vec2(x*.032 + slip.z - clock*.00074,slip.z*.715 + .001*clock);
        float strands = texture2D(field,p).r + texture2D(field,p*4.917).r*.34;
        float fog = smoothstep(27.,143.,depth)*(1.-smoothstep(389.,676.,depth));
        fog *= smoothstep(0.,.181,v)*(1.-smoothstep(.69,.99,v));
        float path = (1.-smoothstep(.218,1.,abs(x)))*(.221+smoothstep(.19,1.1,strands)*.842);
        gl_FragColor = vec4(.997,.736,.412,shine*slip.w*path*fog);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  mesh.name = 'Sunlit spray';
  mesh.renderOrder = -10;
  mesh.visible = false;
  return {
    mesh, pools, shine,
    update(t: number, along: number, storm: number) {
      const s = along - storm;
      shine.value = storm ? 0.164 * smooth(47, 154, s) * smooth(411, 284, s) : 0;
      mesh.visible = shine.value > 0.001;
      clock.value = t;
    },
  };
}

export type Sunbreak = ReturnType<typeof sunbreak>;
