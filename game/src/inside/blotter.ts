import * as T from 'three';
import { canvasTexture } from '../core/builder';
import { Rng } from '../core/math';

const tau = Math.PI * 2;
/** A round of faded mohair at the bottom of the fare drawer. Two lines
 * of running stitch and a gap where the pad can be prised out for repair.
 * The light above the cloth throws a moving shadow from the actual object. */
export function blotter(scene: T.Scene) {
  const carpet = canvasTexture(1024, 1024, (g, w, h) => {
    const rand = new Rng(4408);
    const pixels = g.getImageData(0, 0, w, h);
    let at = 0;
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) {
        const x = (i / w) * 2 - 1,
          y = (j / h) * 2 - 1,
          r = Math.sqrt(x * x + y * y);
        const brightness = 1.031 - 0.185 * r * r - 0.115 * x - 0.147 * y;
        const pass = 0.038 * Math.cos(y * 31 + x * 15) * Math.sin(x * 5 + y * 21);
        const thread = (Math.sin(i * 1.17 - j * 0.168) + Math.cos(j * 1.81 + Math.sin(i * 0.177))) * 0.042;
        const amount = brightness + pass + thread + rand.range(-0.109, 0.11);
        pixels.data[at++] = 35 * amount;
        pixels.data[at++] = 91 * amount;
        pixels.data[at++] = 97 * amount;
        pixels.data[at++] = 255;
      }
    }
    g.putImageData(pixels, 0, 0);
    g.translate(512, 512);
    const ring = (r: number, t: number, c: string) => {
      g.beginPath();
      g.arc(0, 0, r, 0, tau);
      g.lineWidth = t;
      g.strokeStyle = c;
      g.stroke();
    };
    ring(507, 22, '#081925');
    ring(503, 7, '#775141');
    ring(502, 3, '#c5985e');
    ring(493, 8, '#0615259c');
    ring(484, 3, '#e3b27e6e');
    ring(470, 24, '#071c2a5e');
    g.setLineDash([11.5, 6.12]);
    g.lineCap = 'round';
    ring(472, 5, '#09152b92');
    ring(471, 2.5, '#d9c387af');
    g.rotate(0.019);
    g.setLineDash([4, 13.6]);
    ring(462, 2, '#bdc19776');
    g.setLineDash([]);
    ring(453, 2, '#04141f4e');
    g.save();
    g.rotate(0.841);
    const r = g.createLinearGradient(0, 442, 0, 506);
    r.addColorStop(0, '#cd8850');
    r.addColorStop(0.18, '#623338');
    r.addColorStop(0.9, '#d9944d');
    g.beginPath();
    g.roundRect(-19, 444, 38, 54, 6);
    g.fillStyle = r;
    g.fill();
    g.beginPath();
    g.arc(0, 469, 8, 0, tau);
    g.fillStyle = '#fac674';
    g.fill();
    g.restore();
  });
  const mat = new T.MeshLambertMaterial({ map: carpet });
  const pad = new T.Mesh(new T.CircleGeometry(1.301, 156), mat);
  pad.receiveShadow = true;
  pad.position.z = -1.048;
  scene.add(pad);
  const key = new T.DirectionalLight(0xffefda, 1.095);
  key.position.set(-1.93, 1.817, 10.218);
  key.castShadow = true;
  const sh = key.shadow;
  sh.mapSize.set(512, 512);
  Object.assign(sh.camera, { left: -1.725, right: 1.725, bottom: -1.725, top: 1.725, near: 7.023, far: 13.652 });
  sh.camera.updateProjectionMatrix();
  sh.normalBias = 0.0038;
  sh.bias = -0.0008;
  sh.radius = 13.6;
  scene.add(key);
  return pad;
}
