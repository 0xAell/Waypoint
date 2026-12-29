import * as T from 'three';
import { Builder, canvasTexture } from '../core/builder';
import { Rng } from '../core/math';
import { rod, type V } from '../elsewhere/props';
import { crownPages } from '../elsewhere/crowns';

/** One spray of leaves painted from a recursively divided stem. The
 * same twigs are reused on the near trees and on distant crowns. */
export function twig() {
  const rng = new Rng(70271);
  return canvasTexture(384, 384, (g) => {
    g.lineCap = 'round';
    function shoot(x: number, y: number, r: number, a: number, depth: number) {
      const u = x + r * Math.sin(a),
        v = y - r * Math.cos(a);
      g.strokeStyle = depth === 3 ? '#473731' : '#53483f';
      g.lineWidth = depth * 1.83 + 0.79;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(u, v);
      g.stroke();
      if (depth) {
        const n = depth === 3 ? 5 : 4;
        for (let j = 0; j < n; j++) {
          const turn = (j / (n - 1) - 0.5) * 1.87 + rng.range(-0.13, 0.13);
          const t = rng.range(0.29, 1.03);
          shoot(x + t * (u - x), y + t * (v - y), r * rng.range(0.63, 0.81), a + turn, depth - 1);
        }
      }
      if (depth >= 2) return;
      for (let j = 0; j < 12; j++) {
        const t = rng.range(-0.13, 1.28);
        const px = x + (u - x) * t + rng.range(-19, 19),
          py = y + (v - y) * t + rng.range(-19, 19);
        if (px < 16 || px > 368 || py < 19 || py > 352) continue;
        const light = rng.range(0.48, 1.12) * (1.15 - (0.28 * py) / 384);
        const k = Math.min(255, Math.floor(light * 239));
        g.fillStyle = 'rgb(' + k + ',' + k + ',' + Math.floor(0.91 * k) + ')';
        const angle = a + rng.range(-1.91, 1.91);
        g.beginPath();
        g.ellipse(px, py, rng.range(4.1, 7.4), rng.range(7.3, 15.3), angle, 0, Math.PI * 2);
        g.fill();
      }
    }
    shoot(191, 381, 126, 0.017, 3);
    shoot(191, 369, 119, -0.34, 3);
  });
}

export function treePicture(branch: HTMLCanvasElement) {
  const rng = new Rng(29127);
  return crownPages(384, 506, (g, species, w, h) => {
    g.lineCap = 'round';
    g.beginPath();
    g.rect(-w * 0.49, 0, w * 0.98, h);
    g.clip();
    const elm = species === 0,
      tall = species === 2;
    g.fillStyle = '#54392d';
    g.beginPath();
    g.moveTo(-11, h);
    g.lineTo(-6, h - 164);
    g.lineTo(4, 135);
    g.lineTo(6, h - 164);
    g.lineTo(13, h);
    g.fill();
    const sprays: { x: number; y: number; len: number; a: number }[] = [];
    for (let j = 0; j < 22; j++) {
      const f = j / 22;
      const sign = j % 2 === 0 ? 1 : -1;
      const x = sign * rng.range(73, 134) * (1 - f * (tall ? 0.93 : elm ? 0.56 : 0.71));
      const y = 271 - 192 * f + rng.range(-22, 13);
      const u = x * rng.range(0.27, 0.67),
        v = y + rng.range(26, 54);
      g.strokeStyle = '#614b33';
      g.lineWidth = rng.range(3.5, 8.1) * (1 - 0.69 * f);
      g.beginPath();
      g.moveTo(0, y + rng.range(87, 114));
      g.quadraticCurveTo(u, v, x, y);
      g.stroke();
      for (let k = 0; k < 4; k++) {
        const px = x + rng.range(-35, 35);
        const py = y + rng.range(-17, 43) + (elm ? 31 * f : 0);
        const len = Math.min(184 - Math.abs(px), py - 1, rng.range(69, tall ? 132 : 119));
        sprays.push({ x: px, y: py, len, a: rng.range(-1.3, 1.43) + sign * 0.29 });
      }
    }
    for (const { x, y, len, a } of sprays) {
      g.save();
      g.translate(x, y);
      g.rotate(a);
      g.drawImage(branch, -len * 0.668, -len * 0.73, len * 1.336, len);
      g.restore();
    }
  });
}

export function summerCrown() {
  const rng = new Rng(548198);
  const points: number[] = [],
    coords: number[] = [],
    shade: number[] = [],
    index: number[] = [],
    normals: number[] = [];
  const trunk = new Builder('indexed');
  const bark = 0x685342;
  trunk.cyl(0.144, 0.223, 3.99, bark, [0, 1.911, 0], undefined, 8);
  trunk.cyl(0.038, 0.155, 3.74, 0x4b382c, [0, 5.68, 0], undefined, 7);
  for (let k = 0; k < 5; k++) {
    const t = 1.258 * k;
    trunk.cyl(0.13, 0.243, 0.49, bark, [0.101 * Math.sin(t), 0.219, 0.101 * Math.cos(t)], undefined, 6);
  }
  const branch = (t: number, r: number, y: number): V => [Math.sin(t) * r, y, Math.cos(t) * r];
  for (let i = 0; i < 17; i++) {
    const u = i / 17;
    const a = 2.4 * i + rng.range(-0.17, 0.19);
    const root = branch(a, 0, 2.97 + 4.1 * u);
    const r = rng.range(1.57, 2.21) - u * u * 1.38;
    const joint = branch(a, r * 0.62, root[1] + 1.37);
    rod(trunk, root, joint, 0.078 - u * 0.047, bark, 6);
    for (const side of [-1, 1]) {
      const tip = branch(a + 0.28 * side, r, joint[1] + rng.range(0.42, 0.94));
      rod(trunk, joint, tip, 0.042 - u * 0.023, 0x4e4134, 5);
      for (let k = 0; k < 3; k++) {
        const t = a + 0.28 * side + (k - 1) * 0.94;
        const c = Math.cos(t),
          s = Math.sin(t);
        const len = rng.range(1.97, 2.66) - u * 0.81;
        const tilt = i >= 14 ? rng.range(0.11, 0.66) : rng.range(0.52, 1.97);
        for (let m = 0; m < 3; m++) {
          const along = m * 0.5,
            run = (along - 0.34) * len;
          const up = run * Math.cos(tilt);
          const distance = run * Math.sin(tilt);
          for (const across of [-1, 0, 1]) {
            const start = points.length / 3;
            const width = across * len * 0.54;
            const sag = 0.24 * Math.abs(across) + 0.17 * along * along;
            points.push(tip[0] + s * distance + c * width, tip[1] + up - sag, tip[2] + c * distance - s * width);
            coords.push(across * 0.5 + 0.5, along);
            const brightness = 0.38 + 0.41 * u + 0.31 * along;
            // The underside takes cooler light. Topmost leaves turn honey
            // against the sky without a second back-face draw.
            const tint = along * 0.5 + u * 0.5 - 0.5;
            shade.push(brightness * (1 + tint * 0.19), brightness, brightness * (1 - tint * 0.24));
            normals.push(0.55 * s, 0.82, 0.55 * c);
            if (m < 2 && across < 1) index.push(start, start + 3, start + 1, start + 1, start + 3, start + 4);
          }
        }
      }
    }
  }
  const leaves = new T.BufferGeometry();
  leaves.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  leaves.setAttribute('normal', new T.Float32BufferAttribute(normals, 3));
  leaves.setAttribute('color', new T.Float32BufferAttribute(shade, 3));
  leaves.setAttribute('uv', new T.Float32BufferAttribute(coords, 2));
  leaves.setIndex(index);
  return { leaves, trunk };
}

export type Layer = 'trunk' | 'leaves' | 'crown';
type Program = Parameters<T.Material['onBeforeCompile']>[0];

/** Local crown shape, prevailing wind and shaft shadows use a common
 * deformation. The tree's foot remains at the exact furniture collider. */
export function sway(u: Record<string, T.IUniform>, s: Program, layer: Layer) {
  Object.assign(s.uniforms, u);
  s.vertexShader =
    'uniform float seconds,storm;\n' +
    s.vertexShader.replace(
      '#include <begin_vertex>',
      /*glsl*/ `
    #include <begin_vertex>
    vec2 root=instanceMatrix[3].xz;
    vec2 east=normalize(instanceMatrix[0].xz),north=normalize(instanceMatrix[2].xz);
    float tree=fract(dot(root,vec2(.15763,.71831)));
    float species=floor(3.*tree);
    float breadth=species<1.?1.141:species>1.?.721:.974;
    float h=clamp(position.y/9.,0.,1.);
    float lift=smoothstep(1.81,4.47,position.y);
    float seed=fract(tree*9.31+.293);
    float gust=sin(seconds*.751+root.y*.117-root.x*.231)
        +.46*cos(seconds*1.25+root.x*.71+root.y*.1);
    vec2 wind=vec2(1.,.41)*(.094+(.117+.101*storm)*gust);
    vec2 bend=vec2(dot(east,wind),dot(north,wind))*h*h;
    float drift=h*(.26+.22*seed);
    bend.x+=sin(2.+seed*5.87+1.7*h)*drift;
    bend.y+=cos(5.4*tree-2.31*h)*drift;
    float bough=1.+lift*(-1.+breadth+.095*(seed-.47));
    transformed.y+=max(0.,position.y-3.62)*(.112*(species-1.)+.112*(seed-.47));
    ${
      layer === 'crown'
        ? `
      vMapUv.x=(species+.016+.968*vMapUv.x)/3.;
      vec2 toEye=cameraPosition.xz-root;
      vec2 right=normalize(vec2(toEye.y,-toEye.x)+.00001);
      transformed.xz=position.x*vec2(dot(east,right),dot(north,right));
    `
        : ''
    }
    ${
      layer === 'leaves'
        ? `
      float ripple=position.y*2.19-position.z*1.51+tree*9.17;
      transformed.y+=uv.y*.071*sin(ripple+seconds*2.54+gust);
    `
        : ''
    }
    transformed.xz=transformed.xz*bough+bend;
  `,
    );
}

export function bark(s: Program) {
  s.vertexShader =
    'varying vec3 wood;\n' +
    s.vertexShader.replace(
      '#include <project_vertex>',
      'wood=position+instanceMatrix[3].xyz*vec3(1.,0.,1.);\n#include <project_vertex>',
    );
  s.fragmentShader =
    'varying vec3 wood; uniform sampler2D field;\n' +
    s.fragmentShader.replace(
      '#include <color_fragment>',
      /*glsl*/ `
    #include <color_fragment>
    vec2 cuts=vec2(wood.x+wood.z*.82,wood.y);
    vec4 grain=texture2D(field,cuts*vec2(.48,.067));
    vec4 rough=texture2D(field,cuts*vec2(1.263,.173)+grain.rg*.062);
    float dark=1.-smoothstep(.29,.46,rough.b*.58+grain.g*.42);
    float ridge=smoothstep(.48,.719,rough.g*.64+grain.b*.36);
    float mantle=smoothstep(.726,.829,.49*grain.r+.34*rough.r+.17*rough.b);
    float foot=smoothstep(-.21,.62,wood.y);
    float tone=(.73+.53*grain.a+.24*rough.g-.65*dark+.47*ridge)*(.47+.53*foot);
    vec3 exposed=mix(diffuseColor.rgb*tone,vec3(.234,.241,.162),mantle*.58);
    float moss=(1.-smoothstep(.04,1.24,wood.y))*smoothstep(.38,.68,grain.g+.28*(rough.g-.5));
    diffuseColor.rgb=mix(exposed,vec3(.047,.074,.04)*tone,moss*.59);
  `,
    ).replace(
      '#include <normal_fragment_maps>',
      /*glsl*/ `
    #include <normal_fragment_maps>
    // Narrow ridges run along the trunk and turn the daylight across it.
    normal=normalize(normal+cross(normal,viewMatrix[1].xyz)*(.091*(ridge-dark)+.117*(rough.r-.5)));
  `,
    );
}
