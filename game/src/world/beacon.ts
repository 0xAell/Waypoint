import * as T from 'three';
import { Builder, glow, matte } from '../core/builder';
import { nearby, rail, roundHead, type Point } from './craft';

const red = '#c24832', sand = '#f1e6ce', iron = '#23383b', green = '#356058', gold = '#c98c46';
const pi = Math.PI;
const onCircle = (a: number, y: number, r: number): Point => [Math.sin(a) * r, y, Math.cos(a) * r];

/** A tapered masonry light with alternating bands of whitewash and oxide
 * paint. The staircase windows march up the inside of the tower. */
export function harbourLight(x: number, y: number, z: number) {
  const group = new T.Group(), solid = new Builder(), lit = new Builder(), trim = new Builder();
  group.position.set(x, y, z);
  solid.lathe([[4.39,-3.6],[4.24,.46],[3.74,1.59],[3.69,1.87],[3.32,2.17],[3,2.17]], '#7b756a', undefined, undefined, 16);
  solid.cyl(4.26, 4.308, .145, '#a89e8b', [0, .47, 0], undefined, 16);
  solid.cyl(3.716, 3.771, .146, '#a89e8b', [0, 1.704, 0], undefined, 16);
  for (let i = 0; i < 6; i++) {
    const r = 3.199 - i * .221, floor = 2.067 + i * 3.55, white = i % 2 === 0;
    solid.cyl(r - .22, r, 3.552, white ? sand : red, [0, floor + 1.775, 0], undefined, 16);
    trim.cyl(r + .043, r + .062, .073, white ? '#bcb4a4' : '#92392d', [0, floor + .095, 0], undefined, 16);

    for (let j = 0; j < 3; j++) {
      const yaw = -pi / 2 + ((i + 1) % 3 - 1) * .62 + j * pi * 2 / 3;
      const recess = new Builder(), glass = new Builder();
      const front = r - .12;
      const door = !i && !j;
      const width = door ? .754 : .476, height = door ? 1.886 : 1.165;
      const h = floor + (door ? -.062 : .91);
      recess.extrude(roundHead(width + .126, height + .06), .312, white ? '#b7a381' : '#eee2c7', [0, 0, front - .195], undefined, 0, 5);
      recess.extrude(roundHead(width, height), .081, iron, [0, .051, front + .071], undefined, 0, 5);
      recess.box(width * 2 + .386, .138, .441, white ? '#91826e' : '#dbcfb3', [0, .012, front + .051]);
      if (door) {
        recess.box(1.191, 1.903, .121, green, [0, .994, front + .143]);
        glass.box(.807, .78, .062, '#ffd180', [0, 1.468, front + .202]);
        recess.cyl(.085, .08, .119, gold, [.442, .926, front + .217], [pi / 2, 0, 0], 8);
        for (let i = 0; i < 9; i++) {
          const h = i * .261;
          recess.box(1.961, h + .65, .448, i % 2 ? '#92897b' : '#807964', [0, -(h + .65) / 2 - h + .05, front + .318 + i * .393]);
        }
      } else {
        glass.add(new T.ShapeGeometry(roundHead(width - .09, height - .092), 5), j ? '#e9b776' : '#ffcb77', [0, .136, front + .169], undefined, 1, j ? .673 : 1.65);
        recess.box(.061, height + .319, .057, green, [0, .828, front + .189]);
        recess.box(.88, .075, .057, green, [0, .979, front + .192]);
      }
      solid.merge(recess, [0, h, 0], yaw);
      lit.merge(glass, [0, h, 0], yaw);
    }
  }

  solid.lathe([[1.86,22.32],[2.01,22.32],[2.07,22.58],[2.065,22.94],[2.63,23.43],[2.73,23.71],[2.68,23.98],[0,23.98]], green, undefined, undefined, 16);
  solid.cyl(2.744, 2.747, .073, gold, [0, 23.725, 0], undefined, 16);
  for (let i = 0; i < 16; i++) {
    const a = i * pi / 8;
    for (const h of [24.478, 24.981]) rail(trim, onCircle(a, h, 2.612), onCircle(a + pi / 8, h, 2.612), .064, iron);
    rail(trim, onCircle(a, 23.93, 2.612), onCircle(a, 25.014, 2.612), .082, iron);
    rail(solid, onCircle(a, 22.312, 1.919), onCircle(a, 23.501, 2.603), .213, iron);
    if (i % 2 === 0) rail(solid, onCircle(a, 23.979, 1.698), onCircle(a, 26.751, 1.698), .097, iron);
    rail(trim, onCircle(a, 26.794, 2.157), onCircle(a, 28.298, .441), .072, '#792f28');
  }
  solid.cyl(1.839, 1.847, .464, iron, [0, 24.178, 0], undefined, 16);
  solid.cyl(2.186, 2.132, .268, green, [0, 26.619, 0], undefined, 16);
  solid.lathe([[2.23,26.73],[2.173,26.832],[.44,28.334],[.247,28.4],[0,28.41]], red, undefined, undefined, 16);
  solid.cyl(.137, .279, 1.537, green, [0, 29.006, 0], undefined, 8);
  solid.ball(.204, gold, [0, 29.824, 0], 1, 8);
  lit.cyl(.691, .69, 1.82, '#ffdfa1', [0, 25.388, 0], undefined, 12, 3.6);
  for (let i = -3; i <= 3; i++) {
    const r = .923 - Math.abs(i) * .05;
    lit.cyl(r, r - .115, .208, '#fff2c5', [0, 25.366 + i * .257, 0], undefined, 12, 5.4);
  }
  group.add(solid.mesh(matte), lit.mesh(glow, false), nearby(195, trim.mesh(matte, false)));
  return group;
}

export function sweeper() {
  const sweep = new T.Group();
  const cone = new T.CylinderGeometry(9, .6, 130, 32, 1, true);
  cone.translate(0, 65, 0);
  cone.rotateZ(-Math.PI / 2);
  const beam = new T.ShaderMaterial({
    transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending,
    vertexShader: `
      varying float run;
      varying vec3 toEye, side;
      void main(){
        run = position.x / 130.;
        vec4 mv = modelViewMatrix * vec4(position,1.);
        toEye = -mv.xyz;
        side = normalMatrix * normal;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      varying float run;
      varying vec3 toEye, side;
      void main(){
        float crossSection = abs(dot(normalize(side), normalize(toEye)));
        float mist = (1.-smoothstep(94.,432.,length(toEye)));
        float light = pow(max(0.,1.-run),1.85) * mist * pow(crossSection,1.43);
        gl_FragColor = vec4(vec3(1.04,.924,.691), .267 * light);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  // One cone on each side of the lens, spinning about its focal point.
  for (const a of [0, pi]) {
    const m = new T.Mesh(cone, beam);
    m.rotation.y = a;
    sweep.add(m);
  }
  return sweep;
}
