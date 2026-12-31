import * as T from 'three';
import { suspension } from './axle';
import { pack } from './packing';
import { Builder, canvasTexture, softenHeadlights } from '../core/builder';
import { clamp, lerp } from '../core/math';
import { BUS, type BusPhysics } from './physics';

const pi = Math.PI;
const half = pi * .5;
const rubber = '#25282c', iron = '#414345', bright = '#c6c1b5', brass = '#b58550';
export const rollRadius = .48;
export const bumpStop = .092;
const centre = .77;

let sidewall: T.Texture;
function castLetters() {
  if (sidewall) return sidewall;
  // Grey is flush with the mould. The shoulders of the letters and the
  // small wear indicators catch the same moving light as the tyre.
  return (sidewall = canvasTexture(512, 512, (c, w) => {
    c.fillStyle = '#808080';
    c.fillRect(0, 0, w, w);
    c.translate(w / 2, w / 2);
    c.textBaseline = 'middle';
    c.textAlign = 'center';
    c.font = '700 19px "Barlow Condensed"';
    for (let i = 0; i < 4; i++) {
      c.save();
      const line = i % 2 ? '255/80 R22.5' : 'STEEL   RADIAL';
      for (let n = 0; n < line.length; n++) {
        c.save();
        c.rotate((n - line.length / 2 + .5) * .062);
        c.fillStyle = '#252525';
        c.fillText(line[n], -.8, -189);
        c.fillStyle = '#e0e0e0';
        c.fillText(line[n], 0, -190.4);
        c.restore();
      }
      c.rotate(pi / 4);
      for (let j = -4; j <= 4; j++) {
        c.save();
        c.rotate(j * .052);
        c.fillStyle = j ? '#adadad' : '#dbdbdb';
        c.fillRect(-1.5, -198, 3, j ? 9 : 15);
        c.restore();
      }
      c.restore();
      c.rotate(half);
    }
    for (const [r, color] of [[168, '#595959'], [170, '#a8a8a8'], [207, '#606060'], [210, '#b4b4b4']] as const) {
      c.strokeStyle = color;
      c.lineWidth = 1.75;
      c.beginPath();
      c.arc(0, 0, r, 0, 2 * pi);
      c.stroke();
    }
  }, false));
}

function wheelFinish(sign: number) {
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: .46, metalness: .21 });
  const down = new T.Vector3(0, -1, 0);
  softenHeadlights(mat);
  const standard = mat.onBeforeCompile;
  mat.onBeforeCompile = (shader, renderer) => {
    standard.call(mat, shader, renderer);
    shader.uniforms.rubberDown = { value: down };
    shader.uniforms.mould = { value: castLetters() };
    shader.uniforms.outer = { value: sign };
    shader.vertexShader = `
      uniform vec3 rubberDown;
      varying vec3 rimPosition;
    ` + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      rimPosition = position;
      // Resting radius is 7 mm below the unloaded tread radius. Compress
      // only the contact patch, never the steel rim or the steering axis.
      float reach = dot(position, rubberDown);
      transformed -= rubberDown * max(0., reach - .48);
    `);
    shader.fragmentShader = `
      uniform sampler2D mould;
      uniform float outer;
      varying vec3 rimPosition;
    ` + shader.fragmentShader.replace('#include <metalnessmap_fragment>', `
      #include <metalnessmap_fragment>
      float radius = length(rimPosition.yz);
      if (radius > .31) {
        // Moulded sidewall relief and diagonal sipes travel with the
        // contact patch. Let the pattern resolve to grey in distant views.
        float side = texture2D(mould, .5 + rimPosition.zy * vec2(-outer,1.)).r;
        float arc = atan(rimPosition.y,rimPosition.z);
        float siping = arc * 52. + abs(rimPosition.x) * 43.;
        float slot = smoothstep(.56,.86,cos(siping)) * smoothstep(.425,.48,radius);
        slot *= 1. - smoothstep(1.5,5.,fwidth(siping));
        diffuseColor.rgb *= (1. + (side - .502) * 1.85) * (1. - .63 * slot);
        roughnessFactor = .66 + slot * .22;
        metalnessFactor = .01;
      }
    `).replace('#include <opaque_fragment>', `
      // Sky and a narrow horizon reflected in the lip of the pressed rim.
      vec3 sight = normalize(vViewPosition);
      vec3 ray = transformDirectionByInverseViewMatrix(reflect(-sight,normal),viewMatrix);
      float lip = 1. - smoothstep(.29,.32,radius);
      float rim = 1. - max(0.,dot(normal,sight));
      float strip = max(0., 1. - abs(ray.y - .178) * 6.5);
      vec3 horizon = vec3(.62,.72,.85) * (.012 + .064 * smoothstep(.03,.43,ray.y))
        + vec3(.32,.26,.185) * strip * strip;
      outgoingLight += horizon * lip * (.27 + .73 * rim)
        * smoothstep(.018,.3,max(diffuseColor.r,diffuseColor.b));
      outgoingLight += vec3(.023,.028,.037) * rim * rim * (1. - lip);
      #include <opaque_fragment>
    `);
  };
  mat.customProgramCacheKey = () => 'road-wheel-v1';
  return { mat, down };
}

/** Turned radial, steel rim, brake drum and grease cap. The positive
 * axial coordinate of every turned part points toward the pavement edge. */
export function wheel(sign: number, rear: boolean) {
  const b = new Builder();
  const axis: [number, number, number] = [0, 0, -sign * half];
  const outward: [number, number, number] = [0, sign * half, 0];
  const tyre: [number, number][] = [
    [.283, -.103], [.322, -.115], [.389, -.126], [.438, -.111],
    [.464, -.09], [.479, -.068], [.487, -.055],
    [.487, -.039], [.474, -.036], [.474, -.032], [.487, -.029],
    [.487, -.005], [.474, -.002], [.474, .002], [.487, .005],
    [.487, .029], [.474, .032], [.474, .036], [.487, .039],
    [.487, .055], [.479, .068], [.464, .09], [.438, .111],
    [.389, .126], [.322, .115], [.283, .103],
  ];
  b.lathe(tyre, rubber, [0, 0, 0], axis, 40);
  if (rear) {
    const pair = tyre.filter((_, i) => i < 7 || i > 18).map(([r, t]) => [r, t * .975] as [number, number]);
    b.lathe(pair, '#191d21', [-sign * .266, 0, 0], axis, 32);
    b.cyl(.286, .286, .277, iron, [-sign * .217, 0, 0], axis, 20);
  } else {
    b.cyl(.108, .087, .064, iron, [-sign * .09, 0, 0], axis, 16);
    b.cyl(.086, .081, .017, '#62544a', [-sign * .122, 0, 0], axis, 16);
  }
  // A recessed plate with real ventilation holes. The darker brake drum
  // stays visible in the back of the holes even at full steering lock.
  b.cyl(.274, .252, .12, '#2b2729', [-sign * .019, 0, 0], axis, 24);
  b.cyl(.221, .218, .018, '#1d2025', [sign * .046, 0, 0], axis, 24);
  b.lathe([
    [.245, -.111], [.291, -.108], [.294, .104], [.303, .118],
    [.307, .131], [.301, .143], [.284, .146], [.276, .142],
    [.269, .122], [.251, .103], [.232, .098],
  ], bright, [0, 0, 0], axis, 36);
  const web = new T.Shape();
  web.absarc(0, 0, .247, 0, 2 * pi);
  for (let i = 0; i < 8; i++) {
    const a = (i + .5) * pi / 4;
    const hole = new T.Path();
    hole.absellipse(.204 * Math.cos(a), .204 * Math.sin(a), .027, .038, 0, 2 * pi, true, a);
    web.holes.push(hole);
  }
  b.extrude(web, .011, '#a49f90', [sign * .089, 0, 0], outward, .002, 6);
  b.lathe([[.164, .097], [.152, .114], [.148, .123], [.108, .129], [.096, .132]],
    '#d8d0b9', [0, 0, 0], axis, 24);
  const ring = (r: number, z: number, width: number, color: string) =>
    b.add(new T.TorusGeometry(r, width, 4, 36), color, [sign * z, 0, 0], outward);
  ring(.429, .116, .003, '#414046');
  ring(.317, .118, .005, '#343338');
  ring(.279, .144, .006, brass);
  ring(.159, .113, .004, '#786b5a');
  b.cyl(.095, .107, .061, iron, [sign * .136, 0, 0], axis, 20);
  b.cyl(.081, .091, .025, '#972f25', [sign * .17, 0, 0], axis, 24);
  b.cyl(.044, .049, .011, '#d39b54', [sign * .184, 0, 0], axis, 12);
  b.cyl(.026, .029, .007, '#764733', [sign * .192, 0, 0], axis, 6);
  for (let i = 0; i < 8; i++) {
    const angle = i * pi / 4;
    const y = Math.cos(angle) * .127, z = Math.sin(angle) * .127;
    b.cyl(.022, .024, .009, '#62544a', [sign * .128, y, z], axis, 8);
    b.cyl(.018, .019, .024, '#c1ab8d', [sign * .144, y, z], axis, 6);
    b.cyl(.01, .011, .008, '#7a7468', [sign * .159, y, z], axis, 8);
  }
  // A valve and a clip-on balance weight break the eightfold symmetry.
  b.cyl(.007, .011, .044, '#201f20', [sign * .119, .247, 0], axis, 8);
  b.cyl(.008, .008, .013, brass, [sign * .142, .247, 0], axis, 7);
  b.box(.017, .016, .048, '#9e948b', [sign * .144, -.293, 0]);
  const { mat, down } = wheelFinish(sign);
  const tread = b.mesh(mat);
  pack(tread.geometry);
  tread.name = rear ? 'Twin radial' : 'Steering radial';
  tread.onBeforeRender = () => {
    const angle = tread.rotation.x;
    down.set(0, -Math.cos(angle), Math.sin(angle));
  };
  return tread;
}

/** A pressed arch lip follows the opening all the way to the sill. */
function arch(paint: Builder, side: number, z: number) {
  const over = Math.asin(.16 / .62);
  const rolled = (r: number, wire: number, col: string, x: number) => {
    const curve = new T.TorusGeometry(r, wire, 5, 28, pi + 2 * over);
    curve.rotateZ(-over);
    paint.add(curve, col, [side * x, rollRadius, z], [0, -half, 0]);
  };
  rolled(.626, .018, '#68271f', 1.252);
  rolled(.617, .008, '#978371', 1.267);
  rolled(.643, .004, '#ce9a53', 1.26);
  for (let i = 0; i <= 8; i++) {
    const a = i * pi / 8;
    paint.cyl(.007, .008, .011, '#c99b61',
      [side * 1.269, rollRadius + .63 * Math.sin(a), z + .63 * Math.cos(a)], [0, 0, half], 6);
  }
}

function contactShade() {
  // A broad penumbra with six dark footprints. Four samples bend the
  // shadow with the road rather than floating beside a banked tyre.
  const shadow = canvasTexture(192, 512, (g, w, h) => {
    g.translate(w / 2, h / 2);
    g.scale(w / 4.5, h / 13.7);
    g.filter = 'blur(12px)';
    g.fillStyle = 'rgba(0,0,0,.75)';
    g.fillRect(-1.22, -5.5, 2.44, 11);
    g.filter = 'blur(3px)';
    for (const sign of [-1, 1]) for (const z of [BUS.front, BUS.rear]) {
      g.fillStyle = 'rgba(0,0,0,.98)';
      for (const x of z > 0 ? [.794, 1.06] : [1.06]) {
        g.fillRect(sign * x - .187, z - .234, .374, .468);
      }
    }
  });
  const geo = new T.PlaneGeometry(4.5, 13.7, 4, 4);
  const blob = new T.Mesh(geo, new T.MeshBasicMaterial({
    map: shadow, transparent: true, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
  }));
  blob.rotation.x = -half;
  blob.position.y = .037;
  blob.renderOrder = 3;
  blob.name = 'Chassis shade';
  return blob;
}

export function underbody(root: T.Group, body: T.Group, paint: Builder) {
  const shadow = contactShade();
  const follow = suspension(root, body, paint, rollRadius);
  root.add(shadow);
  for (const side of [-1, 1]) {
    for (const [a, b] of [[-5.34, -3.19], [-2.81, 2.76], [3.14, 5.34]]) {
      paint.box(.123, .108, b - a, '#212327', [side * .468, .301, (a + b) * .5]);
      paint.box(.138, .021, b - a, '#434146', [side * .468, .256, (a + b) * .5]);
    }
    for (const z of [BUS.front, BUS.rear]) {
      const w = z > 0 ? .542 : .32;
      const x = side * (1.207 - w * .5);
      paint.box(w, .315, .031, '#191c21', [x, .302, z + .577]);
      paint.box(w, .036, .052, '#635e52', [x, .33, z + .577]);
      paint.box(w - .013, .02, .036, '#463f39', [x, .168, z + .577]);
      for (let i = -2; i <= 2; i++) {
        paint.box(.007, .129, .037, '#343234', [x + i * .057, .248, z + .577]);
      }
      arch(paint, side, z);
    }
  }

  const pos = shadow.geometry.getAttribute('position') as T.BufferAttribute;
  const uv = shadow.geometry.getAttribute('uv');
  pos.setUsage(T.DynamicDrawUsage);
  // Put the four inner grid corners directly under their respective hubs.
  for (let i = 0; i < pos.count; i++) {
    const row = Math.floor(i / 5);
    if (row === 1 || row === 3) pos.setY(i, row === 1 ? -BUS.front : -BUS.rear);
    if (i % 5 === 1 || i % 5 === 3) pos.setX(i, i % 5 === 1 ? -BUS.track / 2 : BUS.track / 2);
    uv.setXY(i, .5 + pos.getX(i) / 4.5, .5 + pos.getY(i) / 13.7);
  }
  const adjust = (travel: Float64Array) => {
    follow(travel);
    for (let i = 0; i < pos.count; i++) {
      const lateral = clamp(.5 + pos.getX(i) / BUS.track, 0, 1);
      const behind = clamp((-pos.getY(i) - BUS.front) / (BUS.rear - BUS.front), 0, 1);
      pos.setZ(i, lerp(lerp(travel[0], travel[1], lateral), lerp(travel[2], travel[3], lateral), behind));
    }
    pos.needsUpdate = true;
  };
  return {adjust, shadow};
}

type Station = { spin: T.Object3D; steer: T.Object3D; front: boolean };

/** The frame rolls about the suspension centre, not an edge at road
 * height. Limit motion at the first bump stop, including while kneeling. */
export function ride(body: T.Group, stations: Station[], p: BusPhysics, doors: number, dt: number) {
  const knee=p.kneel;
  const sag=p.transit?Math.max(.012*doors,.046*knee):.05*doors;
  const air=p.airRide;
  const dive=p.dive-.00625*knee+(air?.dive??0), lean=p.lean+.021*knee+(air?.lean??0);
  let heave = p.heave + (air?.heave??0) - Math.abs(p.lean) * .35 - (Math.abs(p.v) < .12 ? sag : 0);
  for (const travel of p.travel) heave = Math.max(heave, travel - bumpStop);
  let weight = 1;
  for (let i = 0; i < stations.length; i++) {
    const { x, z } = stations[i].steer.position;
    const drop = dive * z + lean * x;
    if (drop > 0) weight = Math.min(weight, Math.max(0, (heave + bumpStop - p.travel[i]) / drop));
  }
  body.rotation.set(dive * weight, 0, -lean * weight);
  body.position.set(0, -centre, 0).applyQuaternion(body.quaternion);
  body.position.y += centre + heave;
  const tan = Math.tan(p.steer);
  for (let i = 0; i < stations.length; i++) {
    const w = stations[i];
    w.steer.position.y = rollRadius + p.travel[i];
    const { x, z } = w.steer.position;
    // Ackermann geometry. During a skid only motion along the steered
    // heading turns the tread, including the speed difference across an axle.
    const a = w.front ? Math.atan(tan / (1 + x * tan / (BUS.rear - BUS.front))) : 0;
    w.steer.rotation.y = a;
    const v = (p.v + p.spin * x) * Math.cos(a) - (p.side + p.spin * z) * Math.sin(a);
    const speed = p.transit && p.rubber ? v + Math.abs(v) * p.rubber[i].slip : v;
    w.spin.rotation.x -= speed * dt * (1 - (p.keel?.share ?? 0)) / rollRadius;
  }
}
