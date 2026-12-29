import * as T from 'three';
import { smooth, clamp } from '../core/math';
import { type Ending } from '../story/route';
import { Paint, halo, brass, half, iron, ink, gold, milk, beam, PI } from './art';
import { crossings } from './quays';
import { Panels, planks } from './panels';
import { beacon, crankcase, yacht } from './diorama';

/**
 * The station is a music-box theatre. The proscenium frames a moving
 * horizon and the rotating brass lighthouse throws a beam across the sea.
 * Every piece has depth, including the boats and the travelling shutters.
 */
function horizon() {
  const shape = new T.Shape();
  shape.moveTo(-2.453, 0.038);
  shape.lineTo(2.453, 0.038);
  shape.lineTo(2.453, 4.733);
  shape.absarc(0, 4.733, 2.453, 0, PI, false);
  shape.closePath();
  const uniforms = { clock: { value: 0 }, night: { value: 0 } };
  const disc = new T.Mesh(
    new T.ShapeGeometry(shape, 36),
    new T.ShaderMaterial({
      uniforms,
      vertexShader: `varying vec2 xy;
    void main(){
      xy=position.xy;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
      fragmentShader: `varying vec2 xy;uniform float clock, night;
    float mottling(vec2 p){
      vec2 u=fract(p*vec2(123.34,456.21));
      u+=dot(u,u+45.32);
      return fract(u.x*u.y);
    }
    float wisps(vec2 p){
      vec2 v=fract(p);
      p=floor(p);
      v=v*v*(3.-2.*v);
      return mix(mix(mottling(p),mottling(p+vec2(1.,0.)),v.x),
        mix(mottling(p+vec2(0.,1.)),mottling(p+1.),v.x),v.y);
    }
    void main(){
      vec2 p=xy;
      float h=p.y-2.48;
      vec3 opening=mix(vec3(1.,.267,.058),vec3(.022,.307,.5),smoothstep(.16,3.58,h));
      vec3 deep=mix(vec3(.198,.084,.231),vec3(.009,.027,.15),smoothstep(-.12,2.67,h));
      vec3 c=mix(opening,deep,night);
      float rim=pow(max(0.,1.-abs(h)*.353),3.);
      c+=mix(vec3(.467,.371,.139),vec3(.232,.149,.239),night)*rim;
      vec2 d=p-vec2(.635,3.562);
      vec3 disc=mix(vec3(1.,.687,.251),vec3(.74,.88,1.),night);
      float r=length(d);
      c+=disc*(.371*exp(-1.453*r)+(1.-smoothstep(.637,.658,r))*1.38);
      float cloud=wisps(p*vec2(1.34,7.8)+vec2(-clock*.046,0.));
      cloud+=.38*wisps(p*vec2(4.,17.)+vec2(-clock*.092,0.));
      c=mix(c,mix(vec3(1.,.659,.301),vec3(.246,.213,.368),night),smoothstep(.87,1.13,cloud)*.43);
      float mountains=.398+.344*cos(p.x*2.681-2.851)+.096*cos(p.x*7.26)+.066*sin(p.x*19.);
      if(h<mountains) c=mix(vec3(.247,.164,.221),vec3(.116,.039,.136),night);
      if(h<.193+.193*sin(p.x*3.24-2.121)+.037*sin(p.x*21.)) c=mix(vec3(.075,.117,.18),vec3(.029,.044,.104),night);
      float v=max(-h,0.);
      float q=33.*log(v+.687);
      float fade=1.-smoothstep(.485,1.64,fwidth(q));
      if(h<0.){
        float flake=wisps(vec2(p.x*7.18-clock*.264,q*2.214+clock*.451));
        float surf=sin(3.5*p.x+q*1.76+clock*.73)*.179+cos(p.x*8.15-q*1.437-clock*.714)*.132;
        float line=pow(max(0.,cos(q*2.47+clock+surf*2.96)),6.)*fade;
        float sun=1.-smoothstep(.117,.663+.078*v,abs(d.x+surf*.753));
        c=mix(vec3(.107,.511,.461),vec3(.016,.082,.142),smoothstep(.03,2.361,v));
        c=mix(c,c*vec3(.313,.463,.621),night);
        c+=vec3(.064,.174,.199)*(surf+(flake-.491)*fade+line);
        c+=disc*sun*(.244+.844*line+.725*smoothstep(.52,.87,flake)*fade);
      }
      float paper=(mottling(floor(p*177.))-.5)*(1.-smoothstep(.009,.031,fwidth(p.x)));
      c*=1.+paper*.089;
      c*=1.-.191*smoothstep(1.053,2.467,abs(p.x));
      gl_FragColor=vec4(max(c,vec3(0.)),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
    }),
  );
  return { disc, uniforms };
}

function shutters(scene: T.Scene, z: number) {
  const casing = new T.Group();
  casing.name = 'Concertina shutters';
  casing.position.z = z;
  scene.add(casing);
  const width = 0.607;
  const p = new Paint(), b = p.b, timber = new Panels();
  b.box(width - 0.006, 4.624, 0.079, '#15505a', [0, 2.36, 0]);
  for (const [y, h] of [[0.726, 1.057], [2.663, 2.397], [4.226, 0.654]]) {
    b.box(0.516, h, 0.029, '#6b492e', [0, y, 0.046]);
    b.box(0.479, h - 0.039, 0.041, '#112936', [0, y, 0.052]);
    timber.front(0, y, 0.081, 0.421, h - 0.107, '#235767', [0.251 * y, 0, 0.194, h * 0.5]);
  }
  for (const y of [0.162, 1.353, 3.889, 4.552]) {
    b.box(0.601, 0.041, 0.046, '#bd7e44', [0, y, 0.086]);
    for (const d of [-1, 1]) b.cyl(0.023, 0.026, 0.107, brass, [d * 0.275, y, 0.076], undefined, 6);
  }
  b.box(0.167, 0.167, 0.031, brass, [0, 4.226, 0.094], [0, 0, PI / 4]);
  b.box(0.077, 0.084, 0.036, ink, [0, 4.226, 0.114], [0, 0, PI / 4]);
  timber.hang(p.group, planks());
  const leaves = p.finish().children.map(obj => {
    const part = obj as T.Mesh;
    const row = new T.InstancedMesh(part.geometry, part.material, 8);
    row.instanceMatrix.setUsage(T.DynamicDrawUsage);
    row.boundingSphere = new T.Sphere(new T.Vector3(0, 2.36, 0.457), 3.54);
    casing.add(row);
    return row;
  });
  const handles = [-1, 1].map(d => {
    const pull = new Paint(), b = pull.b;
    b.box(0.067, 4.487, 0.073, brass, [-d * 0.241, 2.376, 0.093]);
    for (const y of [1.799, 2.386]) b.cyl(0.094, 0.094, 0.167, '#aa6c3f', [0, y, 0.148], [half, 0, 0], 10);
    b.cyl(0.047, 0.047, 0.646, brass, [0, 2.087, 0.243], undefined, 9);
    casing.add(pull.finish());
    return pull.group;
  });
  // Each leaf rotates about its middle. Alternating pairs share a hinge
  // line when unfolded, and travel the same distance as the handles.
  const panel = new T.Object3D();
  let last = -1;
  return (open: number) => {
    if (open === last) return;
    last = open;
    const theta = open * 1.454, dx = width * Math.cos(theta), z = 0.186 + width * 0.5 * Math.sin(theta);
    for (let i = 0; i < 8; i++) {
      const k = i % 4, d = i < 4 ? -1 : 1;
      panel.position.set(d * (2.431 - (k + 0.5) * dx), 0, z);
      panel.rotation.y = d * theta * (k % 2 ? -1 : 1);
      panel.updateMatrix();
      for (const row of leaves) row.setMatrixAt(i, panel.matrix);
      if (k === 3) {
        const pull = handles[d < 0 ? 0 : 1];
        pull.position.copy(panel.position);
        pull.rotation.copy(panel.rotation);
      }
    }
    for (const row of leaves) row.instanceMatrix.needsUpdate = true;
  };
}

export function harbour(scene: T.Scene) {
  const root = new T.Group();
  root.position.set(0, 0, -61.989);
  scene.add(root);
  const { disc, uniforms } = horizon();
  root.add(disc);
  const play = new T.Group(), p = new Paint();
  root.add(play);
  const crank = crankcase(play, p);
  beacon(p);
  play.add(p.finish());
  const ships = [yacht(0), yacht(1), yacht(2)];
  play.add(...ships);
  const x = -1.543;
  // A folded fan of warm light, fading towards the edges and the far
  // side of the backdrop. It stays in the depth of the model theatre.
  const beamForm = new T.BufferGeometry();
  const verts: number[] = [], colors: number[] = [], triangles: number[] = [];
  for (let i = 0; i <= 8; i++) {
    for (let j = 0; j <= 10; j++) {
      const u = i / 8, v = j * 0.2 - 1;
      verts.push(3.794 * u, v * (0.064 + u * 0.661), 0);
      const brightness = (1 - Math.pow(u, 1.59)) * (1 - smooth(0.361, 1, Math.abs(v)));
      colors.push(brightness, brightness, brightness);
      if (i && j) {
        const k = i * 11 + j;
        triangles.push(k - 12, k - 1, k, k - 12, k, k - 11);
      }
    }
  }
  beamForm.setAttribute('position', new T.Float32BufferAttribute(verts, 3));
  beamForm.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  beamForm.setIndex(triangles);
  const light = new T.Mesh(
    beamForm,
    new T.MeshBasicMaterial({
      color: '#ffdb83',
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      opacity: 0.3,
    }),
  );
  light.position.set(x, 4.582, 0.423);
  play.add(light);
  const gulls = Array.from({ length: 5 }, (_, j) => {
    const wings = [-1, 1].map((side) => {
      const wing = new Paint();
      beam(wing.b, [0, 0, 0], [side * 0.138, 0.061, 0], 0.019, ink);
      beam(wing.b, [side * 0.138, 0.061, 0], [side * 0.226, 0.029, 0], 0.015, ink);
      return wing.finish();
    });
    const bird = new T.Group();
    bird.add(...wings);
    bird.scale.setScalar(0.46 + 0.113 * j);
    root.add(bird);
    return { bird, wings };
  });
  const fold = shutters(scene, root.position.z);
  const wash = halo(root, [0.64, 3.52, 0.89], 8, gold, 0.27);
  return {
    root,
    update(end: Ending | undefined, t: number, elapsed: number) {
      const open = end ? smooth(0.06, 2.97, elapsed) : 0;
      fold(open);
      if (!(root.visible = !!end)) return;
      // The shallow stage moves into its full relief as the doors fold.
      play.scale.z = 0.194 + 0.806 * smooth(0.717, 1, open);
      crank(t);
      uniforms.clock.value = t;
      uniforms.night.value = end === 'roam' ? 1 : end === 'bridge' ? 0.51 : 0;
      wash.material.opacity = (0.197 + 0.134 * (1 - open)) * open;
      light.material.opacity = Math.pow((1 + Math.sin(t * 2.02)) * 0.5, 4) * 0.407;
      light.rotation.z = -0.074 + 0.097 * Math.cos(t * 2.02);
      ships.forEach((ship, j) => {
        ship.position.set(
          0.882 + Math.sin(t * (0.31 - j * 0.033) + j * 3.73) * [0.77, 0.596, 0.869][j],
          [1.065, 1.742, 2.137][j] + (0.058 - j * 0.013) * Math.cos(1.87 * t + j),
          0.263 - j * 0.083,
        );
        ship.rotation.z = 0.074 * Math.sin(t * 1.6 + j);
      });
      gulls.forEach(({ bird, wings }, j) => {
        bird.position.set(Math.sin(t * 0.59 + j * 0.31) * 1.22 + 0.23, 4.97 + 0.49 * Math.cos(t * 0.51 + j), 0.179);
        wings.forEach((m, i) => (m.rotation.z = (i ? 1 : -1) * 0.37 * Math.sin(t * 6.02 + j * 2.2)));
      });
    },
  };
}

// Each folding tread has a hinge and two running lights. Instance the
// repeated pieces so the full fifty-two metre footbridge costs two calls.
export function footbridge(scene: T.Scene) {
  const width = 2.12;
  const count = 104;
  const step = new Paint(),
    { b, l } = step;
  b.box(width, 0.127, 0.511, iron, [0, -0.082, 0]);
  for (const s of [-1, 1]) {
    b.box(width - 0.051, 0.029, 0.235, '#995235', [0, -0.022, 0.119 * s]);
    b.box(0.087, 0.126, 0.493, brass, [s * 1.034, -0.023, 0]);
    l.box(0.031, 0.02, 0.474, milk, [0.981 * s, 0.012, 0], undefined, 2.26);
    b.cyl(0.067, 0.067, 0.11, brass, [s * 1.108, -0.029, 0], [0, 0, half], 9);
    b.box(0.064, 0.019, 0.213, brass, [s * 0.217, 0.007, 0.036], [0, 0.593 * s, 0]);
    for (const x of [-1, 1]) l.cyl(0.019, 0.02, 0.01, gold, [x * 0.87, 0.003, s * 0.123], undefined, 6, 1.93);
  }
  const pieces = step.finish().children.map((m) => {
    const panel = m as T.Mesh;
    const mesh = new T.InstancedMesh(panel.geometry, panel.material, count);
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    scene.add(mesh);
    return mesh;
  });
  const v = new T.Object3D();
  let last = -1;
  return (end: Ending | undefined, elapsed: number) => {
    const on = end === 'bridge';
    for (const g of pieces) g.visible = on;
    if (!on) {
      last = -1;
      return;
    }
    const time = clamp(elapsed, 0, 6.23);
    if (last === time) return;
    last = time;
    for (let j = 0; j < count; j++) {
      const z = -2.251 - j * 0.5;
      // At existing east-west crossings the brass seams sit just above
      // the older boards. The rest hinge up out of the water.
      const up = smooth(0, 0.778, time - j * 0.052);
      const crossing = crossings.some((center) => Math.abs(center - z) < 1.88);
      v.rotation.x = (1 - up) * 1.48;
      v.position.set(0, 0.022 + (crossing ? 0.018 : 0) - (1 - up) * 1.37 + 0.269 * Math.sin(up * PI), z);
      v.updateMatrix();
      for (const mesh of pieces) mesh.setMatrixAt(j, v.matrix);
    }
    for (const mesh of pieces) mesh.instanceMatrix.needsUpdate = true;
  };
}
