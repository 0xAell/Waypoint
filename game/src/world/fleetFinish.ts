import * as T from 'three';
import { lampSpread } from '../core/pigment';
import { Builder, canvasTexture, enamel } from '../core/builder';
import type { Rng } from '../core/math';
import { grain, wash, type Point } from './craft';

type Rect = [number, number, number, number];
type Brush = CanvasRenderingContext2D;
const front: Rect = [0,0,512,234], rear: Rect = [512,0,512,234];
const side: Rect = [0,240,352,194], quarter: Rect = [352,240,272,194], cab: Rect = [624,240,400,194];
const vanRear: Rect = [0,448,264,208], taxi: Rect = [768,448,256,87], checks: Rect = [768,546,256,96];
const post: Rect = [272,448,480,208], bakery: Rect = [792,671,224,101], flowers: Rect = [792,785,224,101];
export const panels = { front, rear, side, quarter, cab, vanRear, taxi, checks };

const vehicleIndex = new WeakMap<Rng, number>();
export function fleetNumber(rng: Rng, number?: number) {
  const index = (number ?? vehicleIndex.get(rng) ?? 0) % 40;
  if (number === undefined) vehicleIndex.set(rng, index + 1);
  return { plate: registration(index), van: [post, bakery, flowers][index % 3] };
}
const registration = (i: number): Rect => [(i % 5) * 156, 666 + Math.floor(i / 5) * 44, 156, 44];

/** Keep the plate, glass and signwriter's paint in the deformable skin.
 * The bumper offsets still refer to the same contiguous vertex ranges. */
export class FleetPanels extends Builder {
  private uv: { offset: number; values: number[] }[] = [];

  panel(rect: Rect, a: Point, b: Point, c: Point, d: Point, reverse = false, left = 0, right = 1) {
    const [x,y,w,h] = rect;
    const corners = [a,b,c,d], pos: number[] = [], values: number[] = [];
    for (const i of reverse ? [0,2,1,0,3,2] : [0,1,2,0,2,3]) {
      pos.push(...corners[i]);
      const u = i < 2 ? left : right, v = i === 0 || i === 3 ? 1 : 0;
      values.push((x + 3 + (w - 6) * u) / 1024, 1 - (y + 3 + (h - 6) * v) / 1024);
    }
    this.uv.push({ offset: this.vertexCount * 2, values });
    const panel = new T.BufferGeometry();
    panel.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    panel.computeVertexNormals();
    this.add(panel, '#ffffff');
  }

  override geometry() {
    const g = super.geometry();
    const uv = new Float32Array(g.attributes.position.count * 2);
    // Plain body panels sample an unprinted white swatch.
    for (let i = 0; i < uv.length; i += 2) {
      uv[i] = .91;
      uv[i + 1] = .047;
    }
    for (const part of this.uv) uv.set(part.values, part.offset);
    this.uv.length = 0;
    g.setAttribute('uv', new T.BufferAttribute(uv, 2));
    return g;
  }
}

function cell(g: Brush, [x,y,w,h]: Rect, draw: () => void) {
  g.save();
  g.translate(x,y);
  g.beginPath();
  g.rect(0,0,w,h);
  g.clip();
  g.scale(w / 512, h / 224);
  draw();
  g.restore();
}

function interior(g: Brush, rect: Rect) {
  cell(g, rect, () => {
    const sky = g.createLinearGradient(0,0,0,224);
    sky.addColorStop(0,'#45617a');
    sky.addColorStop(.51,'#2e4555');
    sky.addColorStop(1,'#a6744c');
    g.fillStyle = sky;
    g.fillRect(0,0,512,224);
    const aft = rect === rear || rect === quarter;
    const windscreen = rect === front || rect === rear;
    const seat = (x: number, y: number, w: number) => {
      g.save();
      g.translate(x,y);
      g.scale(w/132,1);
      g.fillStyle = '#17202b';
      g.fillRect(-23,25,9,56);
      g.fillRect(14,25,9,56);
      for (const [dx,dy,width,height] of [[-44,-19,88,75], [-78,68,156,127]]) {
        g.beginPath();
        g.roundRect(dx,dy,width,height,19);
        g.fill();
        g.lineWidth = 4;
        g.strokeStyle = '#293038';
        g.stroke();
      }
      g.restore();
    };
    wash(g,91,113,192,123,'#f5bc8840');
    g.fillStyle = '#16202b';
    g.fillRect(0,0,512,18);
    if (rect === vanRear) {
      for (let j = 0; j < 4; j++) {
        g.fillStyle = j % 2 ? '#604a38' : '#7f6041';
        g.fillRect(-44 + j * 158, j % 2 ? 86 : 124, 149,166);
        g.fillStyle = '#967447';
        g.fillRect(19 + j * 158, j % 2 ? 86 : 124, 21,166);
      }
      g.fillStyle = '#18242f';
      for (let i = 0; i < 9; i++) g.fillRect(27 + i * 58,0,7,224);
      g.fillRect(0,108,512,7);
    } else if (windscreen) {
      g.fillRect(72,0,21,224);
      g.fillRect(419,0,21,224);
      g.fillRect(0,149,512,75);
      if (aft) {
        g.fillStyle = '#212e38';
        g.fillRect(42,31,428,18);
        wash(g,221,117,141,71,'#dc9d5152');
      }
      seat(139,aft?106:74,aft?111:98);
      seat(373,aft?106:74,aft?111:98);
      if (!aft) {
        g.fillStyle = '#121c28';
        g.fillRect(250,0,12,32);
        g.beginPath();
        g.roundRect(212,25,88,24,9);
        g.fill();
        g.strokeStyle = '#131a20';
        g.lineWidth = 11;
        g.beginPath();
        g.arc(374,202,60,0,7);
        g.stroke();
        g.fillRect(0,191,512,33);
        g.fillStyle = '#ba7850';
        g.fillRect(207,184,24,5);
      } else {
        g.fillStyle = '#171f23';
        g.fillRect(0,196,512,28);
        g.fillStyle = '#ad563e53';
        for (let j = 0; j < 7; j++) g.fillRect(0,38 + j * 23,512,1.8);
      }
    } else {
      g.fillStyle = '#17242e';
      g.fillRect(54,0,44,224);
      g.fillRect(405,0,72,224);
      g.fillRect(0,164,512,60);
      seat(aft ? 106 : 332, 84, 131);
      if (!aft) {
        g.fillStyle = '#121a24';
        g.fill(new Path2D('M-3 144 Q69 118 132 175 L224 224 H0 Z'));
        g.strokeStyle = '#151b21';
        g.lineWidth = 16;
        g.beginPath();
        g.ellipse(183,177,26,58,.624,0,7);
        g.stroke();
      }
    }
    // Cool sky above the beltline, muted cabin silhouettes below. Keep
    // the specular response from the actual headlamps and street lights.
    const sheen = g.createLinearGradient(0,0,24,226);
    sheen.addColorStop(0,'#8db1c46e');
    sheen.addColorStop(.63,'#59788540');
    sheen.addColorStop(1,'#18243b44');
    g.fillStyle = sheen;
    g.fillRect(0,0,512,224);
    g.fillStyle = '#d2e9fb14';
    g.fill(new Path2D('M131 0H223L14 224H-64ZM233 0H258L47 224H22Z'));
    g.fillStyle = '#cde0ec1c';
    g.fillRect(0,0,512,8);
    g.strokeStyle = '#10232f8d';
    g.lineWidth = 14;
    g.strokeRect(0,0,512,224);
  });
}

function signage(g: Brush) {
  for (let i = 0; i < 40; i++) {
    const [x,y,w,h] = registration(i);
    g.fillStyle = '#e5dcc2';
    g.fillRect(x,y,w,h);
    g.fillStyle = '#274761';
    g.fillRect(x,y,17,h);
    g.fillStyle = '#dbc585';
    g.fillRect(x + 7,y + 18,6,8);
    g.fillStyle = '#18202a';
    g.font = '700 35px "Barlow Condensed"';
    g.textAlign = 'center';
    g.letterSpacing = '2px';
    const letters = ['JN','FR','PN','RH','EV','CT','QB'][i % 7];
    g.fillText(letters + ' ' + (126 + i * 197 % 845), x + 84, y + 34, 123);
  }
  cell(g, checks, () => {
    g.fillStyle = '#d69f32';
    g.fillRect(0,0,512,224);
    g.fillStyle = '#272321';
    for (let j = 0; j < 2; j++) for (let i = j; i < 20; i += 2) g.fillRect(i * 25.6,j * 112,25.6,112);
  });
  cell(g, taxi, () => {
    g.fillStyle = '#f1ce6e';
    g.fillRect(0,0,512,224);
    g.fillStyle = '#211f1b';
    g.letterSpacing = '18px';
    g.textAlign = 'center';
    g.font = '700 198px "Barlow Condensed"';
    g.fillText('TAXI',263,182,438);
  });
  for (const [rect, background, title, subtitle] of [
    [post, '#354e57', 'NIGHT POST', 'PARCEL SERVICE'],
    [bakery, '#72453a', 'THE LATE LOAF', 'NIGHT BAKERY'],
    [flowers, '#35594d', 'NORTH QUAY', 'FLOWERS'],
  ] as const) cell(g, rect, () => {
    g.fillStyle = background;
    g.fillRect(0,0,512,224);
    g.strokeStyle = '#dfb17c';
    g.lineWidth = 5;
    g.strokeRect(15,15,482,194);
    g.fillStyle = '#f5e5bd';
    g.letterSpacing = '3px';
    g.font = '700 96px "Barlow Condensed"';
    g.textAlign = 'center';
    g.fillText(title,256,115,442);
    g.font = '600 44px "Barlow Condensed"';
    g.letterSpacing = '7px';
    g.fillText(subtitle,256,179,432);
    g.fillStyle = '#e4bb84';
    g.fillRect(43,139,426,3);
  });
}

let shadeMap: T.Texture | undefined;

/** One soft footprint for the 3.7 × 6.67 m plane shared by traffic.
 * Give the rubber a patch of its own, even without shadow maps. */
export function tyreContact(shade: T.Mesh) {
  if (typeof document === 'undefined' || !(shade.material instanceof T.MeshBasicMaterial)) return;
  shadeMap ??= canvasTexture(128,256,(g,w,h) => {
    g.translate(w / 2, h / 2);
    g.scale(w / 3.7, h / 6.67);
    wash(g,0,0,1.491,3.172,'#ffffffcd');
    for (const z of [-1.34,1.34]) {
      wash(g,0,z,1.387,1.439,'#ffffffbc');
      for (const x of [-.838,.838]) {
        wash(g,x,z,.546,.721,'#ffffffaa');
        wash(g,x,z,.258,.296,'#fffffffa');
      }
    }
  });
  shade.material.map = shadeMap;
}

let material: T.MeshStandardMaterial | undefined;

export function carPaint() {
  if (material) return material;
  if (typeof document === 'undefined') return enamel;
  const map = canvasTexture(1024,1024,(g,w,h) => {
    g.fillStyle = '#ffffff';
    g.fillRect(0,0,w,h);
    for (const pane of [front,rear,side,quarter,cab,vanRear]) interior(g,pane);
    signage(g);
    grain(g,7,30344);
    g.fillStyle = '#ffffff';
    g.fillRect(792,892,232,132);
  });
  const finish = new T.MeshStandardMaterial({ map, vertexColors: true, roughness: .415, metalness: .165 });
  finish.onBeforeCompile = shader => {
    // Model the broad footprint of dipped lamps across the bodywork.
    const lights = lampSpread(574);
    shader.fragmentShader = shader.fragmentShader.replace('#include <lights_pars_begin>', lights)
      .replace('#include <aomap_fragment>', `
        #include <aomap_fragment>
        vec3 gleam = reflectedLight.directSpecular;
        reflectedLight.directSpecular /= 1. + max(max(gleam.r,gleam.g),gleam.b) * 9.;
      `)
      .replace('#include <opaque_fragment>', `
        bool plain = vMapUv.x > .76 && vMapUv.y < .126;
        bool windowPane = vMapUv.y > .573 || (vMapUv.x < .26 && vMapUv.y > .353);
        bool beacon = vMapUv.x > .749 && vMapUv.y > .474 && vMapUv.y < .569;
        if (windowPane) {
          float edge = 1. - abs(dot(normal,normalize(vViewPosition)));
          outgoingLight += .24*diffuseColor.rgb + vec3(.023,.044,.065) * edge * edge;
        } else if (!plain) {
          outgoingLight = .57 * outgoingLight + diffuseColor.rgb * (beacon ? 1.45 : .192);
        }
        float peak = max(max(outgoingLight.r,outgoingLight.g),outgoingLight.b);
        float excess = max(0.,peak - .45);
        outgoingLight *= min(1., (.45 + excess/(1. + 1.27*excess)) / max(.001,peak));
        #include <opaque_fragment>
      `);
  };
  finish.customProgramCacheKey = () => 'waypoint-coach-paint';
  return material = finish;
}
