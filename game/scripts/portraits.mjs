// Use the same bones, expressions and clothing as on the road. This little
// photo studio runs when we bake the game, never during a player's shift.
import { bake } from './sheet.mjs';

async function portraits(T, cast) {
  const scene = new T.Scene(),
    renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
  const size = 320;
  renderer.setSize(size * 3, size * 3, false);
  renderer.setClearColor(0, 0);
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.07;
  const sheet = document.createElement('canvas');
  sheet.width = 5 * size;
  sheet.height = 2 * size;
  const ink = sheet.getContext('2d', { willReadFrequently: true });
  ink.imageSmoothingQuality = 'high';
  const lamp = (color, power, x, y, z) => {
    const light = new T.DirectionalLight(color, power);
    light.position.set(x, y, z);
    scene.add(light);
  };
  scene.add(new T.HemisphereLight(0xf7e8e1, 0xc09580, 1.36));
  lamp(0xffe4bb, 2.41, 2.9, 3.8, -4.7);
  lamp(0xaddcfe, 0.92, -3, 1.3, -2.8);
  lamp(0xffc680, 3.5, -0.56, 1.4, 1.9);
  const camera = new T.PerspectiveCamera(19, 1, 0.1, 12);
  for (const [i, def] of cast.entries()) {
    const actor = def.figure();
    scene.add(actor.root);
    const side = i % 2 === 1 ? 1 : -1;
    actor.turn = -0.27 * side;
    actor.focus = true;
    for (let j = 1; j <= 60; j++) actor.update(1 / 60, j / 60);
    actor.root.updateMatrixWorld(true);
    const head = actor.head.getWorldPosition(new T.Vector3());
    // Aim relative to the head joint. Leave room for Tock’s clock,
    // Jac’s cap, Kappa’s water bowl and Wick’s lamp.
    const [x, y, field] = {
      professor: [0.035, 0.067, 0.953],
      plumber: [0.01, -0.033, 0.81],
      kappa: [0.006, -0.041, 0.747],
      officer: [0, 0.074, 0.953],
      mothman: [0.012, -0.035, 0.764],
      bigfoot: [0.01, -0.016, 0.858],
      yaga: [-0.038, -0.065, 0.79],
      count: [0, -0.072, 0.785],
      horseman: [-0.011, 0.024, 0.9],
      hermit: [0.004, -0.012, 0.835],
    }[def.id];
    const aim = head.clone().add(new T.Vector3(x, y, 0).multiplyScalar(actor.scale));
    const dist = (field * actor.scale) / (2 * Math.tan((camera.fov * Math.PI) / 360));
    camera.position
      .set(0.28 * side, 0.058, -1)
      .normalize()
      .multiplyScalar(dist)
      .add(aim);
    camera.lookAt(aim);
    scene.updateMatrixWorld(true);
    renderer.render(scene, camera);
    const k = (i % 5) * size,
      j = Math.floor(i / 5) * size;
    ink.drawImage(renderer.domElement, k, j, size, size);
    const pixels = ink.getImageData(k, j, size, size).data;
    let first = size,
      last = -1,
      left = size,
      right = -1,
      coverage = 0;
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        if (pixels[4 * (y * size + x) + 3] < 36) continue;
        coverage++;
        first = Math.min(y, first);
        last = Math.max(y, last);
        if (y < size * 0.56) {
          left = Math.min(x, left);
          right = Math.max(x, right);
        }
      }
    if (first < 5 || coverage < 5000) throw Error('Missing portrait ' + def.id + ' (top = ' + first + ', pixels = ' + coverage + ')');
    console.log(def.id, first, last, left, right);
    actor.dispose();
  }
  renderer.dispose();
  return sheet.toDataURL('image/webp', 0.958);
}
await bake('riders.webp', '/src/passengers/rules.ts', 'SPECIALS', portraits);
