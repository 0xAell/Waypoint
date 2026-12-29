// Re-bake the journal's ten miniatures from the same hand-built models
// the player can turn over on the velvet pad. No game or audio loop here.
import { bake } from './sheet.mjs';

async function contactSheet(T, Drawer) {
  await document.fonts.ready;
  const scope = new Drawer();
  scope.scene.background = null;
  scope.pad.visible = false;
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
  const size = 256;
  renderer.setSize(3 * size, 3 * size, false);
  renderer.setClearColor(0, 0);
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.012;
  const sheet = document.createElement('canvas');
  sheet.width = size * 5;
  sheet.height = size * 2;
  const ink = sheet.getContext('2d', { willReadFrequently: true });
  ink.imageSmoothingQuality = 'high';
  for (let i = 0; i < 10; i++) {
    scope.show(i);
    scope.frame(3 * size, 3 * size);
    const k = (i % 5) * size,
      j = Math.floor(i / 5) * size;
    renderer.render(scope.scene, scope.camera);
    ink.drawImage(renderer.domElement, k, j, size, size);
    const scan = ink.getImageData(k, j, size, size).data;
    let count = 0;
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const alpha = scan[4 * (x + y * size) + 3];
        if (alpha < 24) continue;
        if (!x || !y || x === size - 1 || y === size - 1) throw Error('Clipped object ' + i);
        count++;
      }
    if (count < 1024) throw Error('Missing object ' + i);
  }
  renderer.dispose();
  return sheet.toDataURL('image/webp', 0.96);
}

await bake('gifts.webp', '/src/inside/case.ts', 'Drawer', contactSheet);
