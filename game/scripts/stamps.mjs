// The stamps and app icon use the same characters, poses and materials
// as the boats and the opening shot. No shipped portrait needs a network.
import { bake } from './sheet.mjs';

async function plates(T, Pip) {
  const { Skipper } = await import('/src/inside/smallPost.ts');
  const scene = new T.Scene();
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
  renderer.setSize(1536, 1536, false);
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.093;
  const cam = new T.PerspectiveCamera(32, 1, 0.01, 10);
  const light = (color, strength, x, y, z) => {
    const l = new T.DirectionalLight(color, strength);
    l.position.set(x, y, z);
    scene.add(l);
  };
  scene.add(new T.HemisphereLight('#fffccc', '#ffdec7', 1.516));
  light('#fff5e7', 2.54, -3.5, 3, 4.6);
  light('#f9a449', 3.11, 2.2, 2.5, -3);
  light('#bbeaff', 0.739, 2, 0.1, 1.17);
  const sheet = (width, height = width) => {
    const page = document.createElement('canvas');
    page.width = width;
    page.height = height;
    const pen = page.getContext('2d');
    pen.imageSmoothingEnabled = true;
    pen.imageSmoothingQuality = 'high';
    return pen;
  };
  const cast = sheet(3 * 512, 2 * 512);
  const folio = {};
  function badge(side, plate, mask) {
    const p = sheet(side);
    p.scale(side / 1024, side / 1024);
    const base = p.createLinearGradient(211, 0, 744, 1000);
    base.addColorStop(0, '#1c555a');
    base.addColorStop(0.4, '#12424b');
    base.addColorStop(1, '#081825');
    p.fillStyle = base;
    p.fillRect(0, 0, 1024, 1024);
    p.translate(512, mask ? 558 : 512);
    const k = mask ? 0.787 : 1;
    p.scale(k, k);
    function circle(x, y, r, color, width = 0) {
      p.beginPath();
      p.arc(x, y, r, 0, Math.PI * 2);
      if (width) {
        p.lineWidth = width;
        p.strokeStyle = color;
        p.stroke();
      } else {
        p.fillStyle = color;
        p.fill();
      }
    }
    // The circle is the brass rim of the station clock.
    circle(0, 59, 440, '#07232f');
    circle(0, 59, 445, '#d88a3e', 16);
    circle(0, 59, 437, '#ffde7e', 7);
    circle(0, 59, 415, '#d79d50', 4);
    p.fillStyle = '#ffc453';
    for (let i = 0; i < 60; i++) {
      p.save();
      p.translate(0, 59);
      p.rotate((i * Math.PI) / 30);
      p.fillRect(-4, -421, 8, i % 5 ? 21 : 46);
      p.restore();
    }
    for (const [x, y, r] of [
      [-361, -350, 62],
      [368, -286, 37],
      [296, -391, 14],
      [-416, -242, 19],
      [447, 263, 26],
      [-407, 310, 37],
    ]) {
      p.save();
      p.translate(x, y);
      p.scale(r, r);
      p.fillStyle = '#ffdf84';
      p.fill(new Path2D('M0 -1 Q .06 -.12 .82 0 Q .06 .12 0 1 Q -.06 .12 -.82 0 Q-.06 -.12 0 -1'));
      p.restore();
    }
    p.shadowColor = '#051320a0';
    p.shadowBlur = side / 26;
    p.shadowOffsetY = side / 30;
    if (mask) p.drawImage(plate, -556, -490, 1112, 1112);
    else p.drawImage(plate, -518, -492, 1036, 1036);
    return p.canvas.toDataURL('image/png');
  }
  for (let i = 0; i < 6; i++) {
    const frame = new T.Group();
    scene.add(frame);
    if (!i) {
      const waypoint = new Pip(frame);
      waypoint.onPlatform(1.33, 1, 86, true, 0);
      waypoint.torso.rotation.set(0, 0, 0);
      waypoint.head.rotation.set(0.047, 0.07, 0.094);
      waypoint.face.update(1.33, 1, 0.14, 0.14);
      waypoint.shadow.visible = false;
      frame.rotation.y = Math.PI;
      cam.position.set(0.23, 1.144, 1.853);
      cam.lookAt(0, 1.04, 0.038);
    } else {
      const pilot = new Skipper(frame, i - 1);
      pilot.step(0.62 + i * 1.43, 1, { x: 0.08, z: 1.39 }, false, false, true);
      pilot.head.rotation.set(-0.096, i % 2 ? -0.14 : 0.11, i % 2 ? 0.098 : -0.066);
      pilot.seat.rotation.y = i % 2 ? 0.048 : -0.048;
      pilot.eyes.forEach((e) => (e.scale.y = 1));
      cam.position.set(0, 0.953, 1.771);
      cam.lookAt(0, 0.817, 0.585);
    }
    renderer.render(scene, cam);
    const x = (i % 3) * 512,
      y = Math.floor(i / 3) * 512;
    cast.drawImage(renderer.domElement, x, y, 512, 512);
    if (!i)
      for (const [name, side, pad] of [
        ['pip-512', 512, false],
        ['pip-192', 192, false],
        ['pip-180', 180, false],
        ['pip-mask', 512, true],
      ]) {
        folio[name + '.png'] = badge(side, renderer.domElement, pad);
      }
    scene.remove(frame);
  }
  folio['stamps.webp'] = cast.canvas.toDataURL('image/webp', 0.968);
  renderer.dispose();
  return folio;
}

await bake('stamps.webp', '/src/inside/pip.ts', 'Pip', plates);
