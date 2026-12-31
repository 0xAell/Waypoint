import * as T from 'three';
import { Builder, canvasTexture } from '../core/builder';
import { Rng, lerp } from '../core/math';
import { latitude, elevation, width } from '../manhattan/line';
import type { Box, Colliders } from '../world/colliders';
import { paths, rise, tunnel } from './chart';
import { drive } from './tracks';

const south = latitude(59),
  north = latitude(97),
  east = -16.7,
  west = -344;
const tileHeight = (south - north) / 5;

// Separate, metre-locked layers preserve foot-scale blades and long paths.
// A two metre overlap on each tile keeps the nearest mip across joins.
function grit() {
  const r = new Rng(7405);
  const tex = canvasTexture(
    384,
    384,
    (ctx, n) => {
      ctx.fillStyle = '#888888';
      ctx.fillRect(0, 0, n, n);
      const speck = (long: number, alpha: number, colors: string[]) => {
        const x = n * r.next(),
          y = n * r.next(),
          d = r.range(1, long),
          k = r.next();
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = r.pick(colors);
        ctx.lineWidth = r.range(0.7, 1.8);
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + d * (k - 0.55), y + d);
        ctx.stroke();
      };
      for (let i = 0; i < 10000; i++) speck(10, 0.15, ['#fff4bd', '#434424', '#222207', '#b7b3ab']);
      for (let i = 0; i < 26000; i++) speck(3.6, 0.44, ['#ddd5b0', '#434424', '#faddae', '#724f34', '#977c49']);
      for (let i = 0; i < 480; i++) speck(8, 0.54, ['#ead786', '#342013', '#dba549']);
    },
    false,
  );
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}
function turf(row: number, detail: T.Texture, roots: readonly Box[]) {
  const start = north + row * tileHeight;
  const map = canvasTexture(768, 1440, (ctx, w, h) => {
    ctx.scale(w / (east - west), h / (tileHeight + 4));
    ctx.translate(-west, 2 - start);
    ctx.fillStyle = '#737d4f';
    ctx.fillRect(west, start - 2, east - west, tileHeight + 4);
    // Shared eight-metre strips carry the same tufts across atlas joins.
    // Include the margin of the largest patch plus the two-metre bleed.
    const dyes = ['#254d4035', '#c1845030', '#60764937', '#b9bd6e28', '#37443236'];
    for (let band = Math.floor((start - 16) / 8); band <= Math.floor((start + tileHeight + 16) / 8); band++) {
      const seed = new Rng(32867 + Math.imul(band, 30109));
      for (let i = 0; i < 48; i++) {
        const x = seed.range(west, east), z = 8 * (band + seed.next());
        ctx.fillStyle = seed.pick(dyes);
        ctx.beginPath();
        ctx.ellipse(x, z, seed.range(2, 14), seed.range(2, 6), seed.range(-2, 2), 0, 6.3);
        ctx.fill();
      }
    }
    ctx.lineJoin = ctx.lineCap = 'round';
    for (let pass = 0; pass < 3; pass++)
      for (const p of paths) {
        const main = p.radius > 4.3,
          horse = p.name === 'BRIDLE PATH',
          walk = p.name === 'Model yacht walk';
        ctx.lineWidth = p.radius * 2 + [1.1, 0.39, 0][pass];
        ctx.strokeStyle =
          pass === 0
            ? '#51412778'
            : pass === 1
              ? main
                ? '#b6b19b'
                : '#856e4f'
              : main
                ? '#676968'
                : horse
                  ? '#966d51'
                  : walk
                    ? '#bfaf93'
                    : '#af9e80';
        ctx.beginPath();
        for (const [x, z] of p.points) ctx.lineTo(x, z);
        ctx.stroke();
      }
    // Offset along the local normal so a painted line doesn't disappear
    // at the turns. Offset the arrows in the direction of travel, too.
    ctx.save();
    ctx.strokeStyle = '#efedd5';
    ctx.lineCap = 'butt';
    for (const d of [-2.46, -2.7, 2.83]) {
      ctx.setLineDash(d > 0 ? [3.6, 5.4] : []);
      ctx.lineWidth = d < 0 ? 0.172 : 0.239;
      ctx.beginPath();
      for (let s = 0; s < drive.length; s += 3.6) {
        const p = drive.at(s, d);
        ctx.lineTo(p.x, p.z);
      }
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.lineWidth = 0.35;
    for (let s = 36; s < drive.length; s += 62) {
      const p = drive.at(s, 0.12);
      if (p.z < start - 6 || p.z > start + tileHeight + 6) continue;
      ctx.save();
      ctx.translate(p.x, p.z);
      ctx.rotate(-p.yaw);
      ctx.beginPath();
      ctx.moveTo(0, 1.4);
      ctx.lineTo(0, -1.5);
      ctx.moveTo(-0.89, -0.13);
      ctx.lineTo(0, -1.5);
      ctx.lineTo(0.89, -0.13);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
    // The park is planted before its ground atlas is painted. Use the
    // measured stump radii once, keeping the shade at the foot of a tree
    // separate from the moving shadow the crown throws on a sunny day.
    const shade = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    shade.addColorStop(0, '#1a2423db');
    shade.addColorStop(0.16, '#29271fb3');
    shade.addColorStop(0.38, '#47342264');
    shade.addColorStop(0.65, '#28372f2d');
    shade.addColorStop(1, '#23372d00');
    ctx.fillStyle = shade;
    for (const { x, z, hx } of roots) {
      const radius = 0.49 + 5.8 * hx;
      if (z + radius < start - 2 || z - radius > start + tileHeight + 2) continue;
      ctx.save();
      ctx.translate(x, z);
      ctx.scale(radius, radius);
      ctx.fillRect(-1, -1, 2, 2);
      ctx.restore();
    }
  });
  map.anisotropy = 4;
  const mat = new T.MeshLambertMaterial({ map, vertexColors: true });
  mat.onBeforeCompile = (s) => {
    s.vertexShader =
      'varying vec2 plot;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nplot=position.xz;');
    s.fragmentShader =
      'varying vec2 plot;uniform sampler2D thatch;\n' +
      s.fragmentShader.replace(
        '#include <map_fragment>',
        `
      #include <map_fragment>
      vec3 a=texture2D(thatch,plot*.1687).rgb;
      vec3 b=texture2D(thatch,plot.yx*vec2(-.063,.048)).rgb;
      float grass=smoothstep(.0,.042,diffuseColor.g-diffuseColor.r);
      vec3 tufts=1.9*(a-vec3(.54,.51,.44))+.87*(b-vec3(.54,.51,.44));
      // Restrict the dried tips to grass. Paths take a softer mineral grain.
      vec3 grain=mix(vec3(dot(tufts,vec3(.26,.42,.19))),tufts,grass);
      diffuseColor.rgb*=max(vec3(.38),1.+grain+grass*vec3(.27,.03,-.34)*(b.r-.54));
   `,
      );
    s.uniforms.thatch = { value: detail };
  };
  mat.customProgramCacheKey = () => 'pond-thatch';
  return mat;
}
function grade(i: number, section: number) {
  const verts: number[] = [],
    ink: number[] = [],
    uv: number[] = [],
    tris: number[] = [];
  const a = north + i * tileHeight,
    y = a + (section * tileHeight) / 6;
  const samples: number[] = [];
  for (let x = east; x > -264; x -= 1.96) samples.unshift(x);
  samples.unshift(-847, -760, -612, -505, -407, -345, -326, -304, -288, -278, -271);
  const rows = 52;
  for (const x of samples) {
    for (let k = 0; k <= rows; k++) {
      const z = lerp(y, y + tileHeight / 6, k / rows);
      const p = verts.length / 3;
      const t =
        0.987 +
        0.061 * Math.cos(x * 0.049 - z * 0.29) +
        0.078 * Math.sin(x * 0.39 + z * 0.089) +
        0.038 * Math.cos(x * 0.76 + z * 0.67);
      verts.push(x, rise(x, z), z);
      ink.push(t, t, t * (1 + 0.11 * Math.sin(z * 0.66 - x * 0.26)));
      uv.push(Math.max(0, (x - west) / (east - west)), 1 - (z - a + 2) / (tileHeight + 4));
      if (p > rows && k < rows) tris.push(p - rows - 1, p - rows, p, p, p - rows, p + 1);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(verts, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(ink, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(tris);
  g.computeVertexNormals();
  return g;
}

/** Cut off the transverse where the real street drops below walking level.
 * The pedestrian walk over it and the service route remain at grade. */
function transverse(col: Colliders) {
  const b = new Builder('indexed'),
    x = tunnel,
    z = latitude(86),
    w = width(86) + 1.24,
    y = elevation(z);
  b.box(2.5, 6, 2 * w + 11, '#645d57', [x - 1, y + 2.6, z]);
  for (const s of [1, -1]) {
    b.box(7, 5.4, 3.6, '#6a665f', [x + 1.4, y + 2.42, z + s * (w + 1.8)]);
    b.box(7.4, 0.43, 4, '#a99884', [x + 1.4, y + 5, z + s * (w + 1.8)]);
    for (let i = 0; i < 8; i++) b.box(7, 0.041, 3.7, '#514c47', [x + 1.42, y + i * 0.61, z + s * (w + 1.8)]);
    col.add({ x: x + 1.4, z: z + s * (w + 1.8), hx: 3.5, hz: 1.81, yaw: 0, surface: 'masonry' });
  }
  b.box(0.28, 4.46, 2 * w, '#191d20', [x + 0.36, y + 2.21, z]);
  for (let i = 0; i < 2 * w - 0.5; i += 0.28)
    b.box(0.29, 4.33, 0.026, '#383936', [x + 0.409, y + 2.14, z - w + 0.16 + i]);
  b.box(8, 0.76, 2 * w, '#7b6756', [x + 1, y + 4.7, z]);
  b.box(8.4, 0.26, 2 * w + 0.35, '#a49577', [x + 1, y + 5.2, z]);
  for (let i = -2; i <= 2; i++) b.box(0.05, 0.31, 0.66, '#dacbb3', [x + 5.01, y + 4.69, z + i * 1.24]);
  col.add({ x: x - 0.97, z, hx: 1.53, hz: w + 5.5, yaw: 0, surface: 'masonry' });
  return b.mesh();
}
export function* parkGround(root: T.Group, col: Colliders) {
  const detail = grit();
  const roots = col.all.filter((b) =>
    b.surface === 'timber' && b.x <= east && b.x >= west && b.hx === b.hz && !b.breakable);
  const groups: { chunk: T.Mesh; mid: number }[] = [];
  for (let i = 0; i < 5; i++) {
    yield 'park bed';
    const mat = turf(i, detail, roots);
    for (let n = 0; n < 6; n++) {
      if (n % 3 === 0) yield 'park grade';
      const chunk = new T.Mesh(grade(i, n), mat);
      chunk.name = `Parkland ${1 + i * 6 + n}`;
      chunk.receiveShadow = true;
      const mid = north + (i + (n + 0.5) / 6) * tileHeight;
      root.add(chunk);
      groups.push({ chunk, mid });
    }
  }
  const shed = transverse(col);
  root.add(shed);
  return (z: number, small: boolean) => {
    for (const { chunk, mid } of groups) chunk.visible = Math.abs(z - mid) < (small ? 391 : 544);
    shed.visible = Math.abs(z - latitude(86)) < 356;
  };
}
