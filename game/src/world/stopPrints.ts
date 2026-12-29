import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { canvasTexture } from '../core/builder';
import { Rng } from '../core/math';
import { wash } from './craft';
import { paintWaypoint } from '../bus/waypoint';
import { STOPS } from './route';

type Brush = CanvasRenderingContext2D;

function stopSign(g: Brush, i: number) {
  const name = STOPS[i].short;
  g.scale(320 / 380, 470 / 480);
  g.fillStyle = '#7e2a22';
  g.beginPath();
  g.roundRect(6, 6, 368, 468, 34);
  g.fill();
  g.strokeStyle = '#f2e6c4';
  g.lineWidth = 8;
  g.beginPath();
  g.roundRect(20, 20, 340, 440, 24);
  g.stroke();
  paintWaypoint(g, 54, 53, 272);
  g.fillStyle = '#f2e6c4';
  g.textAlign = 'center';
  g.font = '800 120px "Barlow Condensed"';
  g.fillText('13', 190, 362);
  let size = 56;
  g.font = `600 ${size}px "Barlow Condensed"`;
  while (g.measureText(name).width > 310) g.font = `600 ${--size}px "Barlow Condensed"`;
  g.fillText(name, 190, 428);
}


const POSTERS: [string, string, string, string][] = [
  ['MISSING', 'one (1) head', 'Answers to “Brom”. Reward.', '#e9dcc0'],
  ['VOTE', 'CHUPACABRA', 'For farms. For goats.', '#d8433a'],
  ['PLEASE', 'do not feed', 'the trolls. Or the internet.', '#4c8a67'],
  ['LAGOON', 'SWIM CLUB', 'All gills welcome. Tuesdays.', '#3a7f9c'],
  ['BRIDGE TOLL', '3 GOATS', 'Exact goats only.', '#d99a3a'],
  ['I WANT', 'TO BELIEVE', 'in a Sunday timetable', '#24364f'],
  ['HAVE YOU', 'SEEN HIM?', 'Tall. Hairy. Owes me $20.', '#cbb68c'],
  ['TO LET', 'HUT, 2 LEGS', 'Will not stay where you left it.', '#6b8a4a'],
  ['BLOOD DRIVE', 'TONIGHT', 'Hosted by the Count', '#8c1f2c'],
  ['ST. AGNES', 'OPEN PLOTS', 'Neighbours very quiet', '#5a5f72'],
  ['LOST', 'glass slipper', 'Size 5. Left foot. Midnight.', '#7fa7c9'],
];

// Two-colour linocuts. Each plate is centred in the same print area.
function cut(g: Brush, i: number, ink: string, paper: string) {
  const spot = ['#a34026', '#4c2626', '#183d3d', '#14344b', '#b33c21', '#eb9353', '#884632', '#2b4438', '#3c131d', '#243447', '#c26038'][i];
  const fill = (path: string, c = ink) => {
    g.fillStyle = c;
    g.fill(new Path2D(path));
  };
  const oval = (x: number, y: number, w: number, h: number, c = ink) => {
    g.fillStyle = c;
    g.beginPath();
    g.ellipse(x, y, w, h, 0, 0, 7);
    g.fill();
  };
  const line = (path: string, c = ink, weight = 3) => {
    g.strokeStyle = c;
    g.lineWidth = weight;
    g.stroke(new Path2D(path));
  };
  g.save();
  g.translate(160, 202);
  if (i === 0) {
    fill('M-94 80L-82 40L-31 21L-23 8L23 8L31 21L82 40L94 80Z');
    fill('M-28 16L0 72L28 16L0 30Z', paper);
    fill('M-11 22L0 28L11 22L11 36L0 31L-11 36Z', spot);
    g.setLineDash([6, 4]);
    line('M-24 10Q-49 -27 -21 -53Q0 -69 22 -53Q49 -26 24 10', spot, 3.4);
    g.setLineDash([]);
    fill('M-45 -51L-45 -58L-29 -58Q-30 -85 0 -86Q31 -85 29 -58L45 -58L45 -51Z');
    line('M-27 -63L27 -63', spot, 6);
    line('M-60 17L-82 4M-52 -6L-71 -28M60 17L82 4M52 -6L71 -28', spot, 4);
    line('M-34 27L-43 41L-21 70M34 27L43 41L21 70', paper, 2);
  } else if (i === 1) {
    oval(0, -4, 76, 76, spot);
    fill('M-34 -29Q-78 -39 -65 -84Q-57 -43 -22 -52M34 -29Q78 -39 65 -84Q57 -43 22 -52');
    fill('M-33 -42L-84 -46Q-69 -11 -47 -14L-32 29L-15 45L-4 74L16 46L33 30L46 -14Q77 -15 84 -46L33 -42L0 -60Z');
    fill('M-34 -19L-9 -9L-29 -6M34 -19L9 -9L29 -6M-10 23L10 23L0 32Z', spot);
    line('M-106 54L-74 35M106 54L74 35M-114 24L-88 14M114 24L88 14', ink, 5);
  } else if (i === 2) {
    fill('M-81 63L-55 -3L-85 -48L-29 -30Q2 -55 28 -30L82 -48L55 -3L81 63Z', spot);
    oval(-22, -11, 10, 10);
    oval(22, -11, 10, 10);
    fill('M-38 16L-16 21L-27 37L-40 12M38 16L16 21L27 37L40 12');
    line('M-44 41Q0 7 44 41', ink, 4);
    g.strokeStyle = ink;
    g.lineWidth = 9;
    g.beginPath();
    g.arc(0, 0, 82, 0, 7);
    g.stroke();
    line('M57 -57L-57 57', ink, 10);
  } else if (i === 3) {
    oval(-28, -25, 53, 53, '#e0a85e');
    fill('M-49 14Q-26 -42 47 -60Q23 -24 61 14Z', spot);
    for (let j = 0; j < 3; j++) {
      line('M-107 20Q-81 -3 -54 20T0 20T54 20T108 20', ink, 7);
      g.translate(0, 22);
    }
  } else if (i === 4) {
    fill('M-112 49L-112 11L112 11L112 49L91 49C75 9 40 9 29 49Z', spot);
    line('M-112 58L112 58', ink, 4);
    for (let j = -1; j <= 1; j++) {
      g.save();
      g.translate(j * 72, 0);
      fill('M-27 -4L-21 -20L-25 -42L-36 -53L-22 -49L0 -53L13 -40L19 -53L35 -47L34 -39L24 -36L24 -4L15 -4L13 -23L-8 -23L-15 -4Z');
      line('M20 -49Q14 -62 3 -66M25 -51Q25 -67 17 -73', ink, 4);
      g.restore();
    }
  } else if (i === 5) {
    fill('M-15 -21L15 -21L63 61L-63 61Z', spot);
    oval(0, -49, 36, 27);
    oval(0, -37, 85, 15);
    for (let x = -54; x < 60; x += 27) oval(x, -33, 6, 4, paper);
    fill('M-26 46L-26 8L24 8Q35 13 35 46Z', paper);
    for (let x = -20; x <= 15; x += 14) {
      g.fillStyle = ink;
      g.fillRect(x, 15, 11, 13);
    }
    for (const x of [-13, 22]) oval(x, 46, 8, 8, paper);
    line('M-101 58L101 58M-66 69L66 69', ink);
  } else if (i === 6) {
    oval(-27, -27, 51, 51, spot);
    fill('M-100 75L-76 64L-46 61L-21 19L-29 -8L-61 19L-73 7L-49 -34L-13 -54Q-4 -89 25 -67L31 -45L19 -31L42 -4L70 9L65 27L27 12L12 0L20 29L51 61L74 63L78 77L40 77L-3 40L-32 75Z');
    for (const x of [-83, 84]) {
      g.save();
      g.translate(x, 16);
      fill('M0 -44L-18 4L-10 4L-25 34L-4 34L-4 47L4 47L4 34L25 34L10 4L18 4Z', ink);
      g.restore();
    }
  } else if (i === 7) {
    fill('M-72 -27L-57 22L57 22L72 -27Z');
    fill('M-93 -17L-13 -84L17 -61L17 -78L43 -78L43 -46L93 -17Z', spot);
    for (const x of [-1, 1]) {
      g.save();
      g.scale(x, 1);
      line('M19 17L29 38L24 58L43 71M23 58L52 58M23 58L12 70', ink, 8);
      fill('M15 -9L43 -9L43 11L15 11Z', spot);
      line('M17 1L42 1M29 -10L29 12', ink, 3);
      g.restore();
    }
  } else if (i === 8) {
    fill('M0 -22Q-50 -77 -111 -46Q-75 -32 -84 4Q-42 -8 -45 33Q-12 9 0 59Q12 9 45 33Q42 -8 84 4Q75 -32 111 -46Q50 -77 0 -22', spot);
    fill('M0 -83C-17 -41 -44 -2 -44 19C-44 82 44 82 44 19C44 -2 17 -41 0 -83');
    line('M-17 19L17 19M0 2L0 36', paper, 10);
  } else if (i === 9) {
    oval(34, -25, 50, 50, '#e7b975');
    fill('M-94 58L-94 11A22 22 0 0 1 -50 11L-50 58L-35 58L-35 -10A35 35 0 0 1 35 -10L35 58L46 58L46 22A21 21 0 0 1 88 22L88 58L104 65L-112 65Z', spot);
    line('M-15 1L15 1M0 -14L0 27', ink, 5);
    line('M-75 76L75 76', ink, 3);
  } else {
    fill('M-98 25Q-73 7 -32 5C-14 5 34 -29 66 -65Q91 -36 70 -16L66 33L53 33L47 -7Q17 -3 -14 33Q-61 49 -98 25');
    line('M-72 23Q-32 25 -11 10M30 -15L64 -43', paper, 4);
    fill('M-45 -62L-38 -42L-22 -37L-38 -31L-45 -12L-51 -31L-71 -37L-51 -42Z', spot);
    line('M-71 56L72 56M-45 68L43 68', ink, 3);
  }
  g.restore();
}

function poster(g: Brush, i: number) {
  const [a, b, c, bg] = POSTERS[i];
  const rng = new Rng(731 + i);
  g.fillStyle = bg;
  g.fillRect(0, 0, 320, 470);
  const bright = ['#e9dcc0', '#cbb68c', '#7fa7c9', '#d99a3a'].includes(bg);
  const ink = bright ? '#2c231f' : '#fbf1da';
  g.strokeStyle = ink;
  g.lineWidth = 4;
  g.strokeRect(14, 14, 292, 442);
  g.lineWidth = 1;
  g.strokeRect(21, 21, 278, 428);
  g.fillStyle = ink;
  g.textAlign = 'center';
  const fit = (text: string, size: number, y: number, weight = 800) => {
    g.font = `${weight} ${size}px "Barlow Condensed"`;
    while (g.measureText(text).width > 261) g.font = `${weight} ${--size}px "Barlow Condensed"`;
    g.fillText(text, 160, y);
  };
  fit(a, 86, 100);
  cut(g, i, ink, bg);
  fit(b, 70, 352);
  g.fillRect(39, 372, 242, 2);
  fit(c, 34, 416, 600);
  const fade = g.createLinearGradient(0, 0, 0, 470);
  fade.addColorStop(0, '#a77d5217');
  fade.addColorStop(.31, '#52392810');
  fade.addColorStop(1, '#2e1d1841');
  g.fillStyle = fade;
  g.fillRect(0, 0, 320, 470);
  wash(g, 152, 25, 227, 236, '#ffe28c31');
  g.globalAlpha = .17;
  for (let j = 0; j < 1700; j++) {
    g.fillStyle = rng.chance(.5) ? ink : bg;
    g.fillRect(2 + rng.range(0, 314), 2 + rng.range(0, 462), rng.range(.8, 3), rng.range(.45, 1.1));
  }
}

function routeStrip(g: Brush, selected: boolean) {
  const red = '#a33424', blue = '#223735', stock = '#ebdcba';
  g.fillStyle = stock;
  g.fillRect(0, 0, 320, 470);
  g.fillStyle = blue;
  g.fillRect(0, 0, 320, 65);
  g.fillStyle = red;
  g.fillRect(0, 0, 67, 65);
  g.fillStyle = stock;
  g.font = '800 47px "Barlow Condensed"';
  g.fillText('13', 12, 48);
  g.font = '700 34px "Barlow Condensed"';
  g.fillText('NIGHT SERVICE', 91, 45);
  g.fillStyle = red;
  g.fillRect(34, 96, 6, 310);
  for (let k = 0; k < STOPS.length; k++) {
    const y = 96 + k * 31;
    g.fillStyle = red;
    g.beginPath();
    g.arc(37, y, selected ? 14 : 9, 0, Math.PI * 2);
    g.fill();
    if (!selected) {
      g.fillStyle = stock;
      g.beginPath();
      g.arc(37, y, 5, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = blue;
    }
    g.font = `${selected ? 800 : 600} 24px "Barlow Condensed"`;
    g.fillText(STOPS[k].name, 62, y + 8);
  }
  g.fillStyle = blue;
  g.fillRect(0, 437, 320, 33);
  g.fillStyle = stock;
  g.font = '600 17px "Barlow Condensed"';
  g.fillText('RETURNS TO CENTRAL STATION', 61, 460);
}

/** One atlas and two meshes for the line. Separate Central's stop pole
 * artwork so the title view can hide that sign with its metalwork. */
export function stopPrints() {
  // All eleven timetables use the same two plates. Only the current
  // row comes from the red plate. Four small pole signs fit in the space
  // of one poster, leaving the illustrations and route type at full size.
  const count = STOPS.length, strip = count + Math.ceil(count / 4);
  const columns = 4, rows = Math.ceil((strip + 2) / columns);
  const cell = (n: number) => [n % columns, Math.floor(n / columns), 1] as const;
  const sign = (i: number) => {
    const [x, y] = cell(count + Math.floor(i / 4));
    return [x + i % 2 * .5, y + Math.floor(i % 4 / 2) * .5, .5] as const;
  };
  const map = canvasTexture(columns * 320, rows * 470, g => {
    const plate = ([x, y, size]: readonly number[], draw: () => void) => {
      g.save();
      g.translate(x * 320, y * 470);
      g.scale(size, size);
      g.beginPath();
      g.rect(0, 0, 320, 470);
      g.clip();
      draw();
      g.restore();
    };
    STOPS.forEach((_, i) => {
      plate(cell(i), () => poster(g, i));
      plate(sign(i), () => stopSign(g, i));
    });
    plate(cell(strip), () => routeStrip(g, false));
    plate(cell(strip + 1), () => routeStrip(g, true));
  });
  const material = new THREE.MeshBasicMaterial({ map, alphaTest: .5 });
  const parts: THREE.BufferGeometry[][] = [[], []];
  const print = (i: number, j: number, w: number, h: number, x: number, y: number, z: number, yaw: number) => {
    const piece = ([u, v, size]: readonly number[], flip: boolean, top = 0, bottom = 1) => {
      const panel = new THREE.PlaneGeometry(w, h * (bottom - top));
      if (flip) panel.rotateY(Math.PI);
      panel.rotateY(yaw);
      panel.translate(x, y + h * (1 - bottom - top) / 2, z);
      const uv = panel.attributes.uv;
      for (let n = 0; n < uv.count; n++) {
        const col = .004 + uv.getX(n) * .992;
        const row = .004 + (uv.getY(n) ? top : bottom) * .992;
        uv.setXY(n, (u + size * col) / columns, 1 - (v + size * row) / rows);
      }
      parts[i === 0 && j === 0 ? 1 : 0].push(panel);
    };
    if (j === 2) {
      const centre = 96 + i * 31;
      const line = (pixel: number) => (pixel / 470 - .004) / .992;
      const a = line(centre - 15.5), b = line(centre + 15.5);
      piece(cell(strip), false, 0, a);
      piece(cell(strip + 1), false, a, b);
      piece(cell(strip), false, b);
    } else {
      for (const flip of [false, true]) piece(j ? cell(i) : sign(i), flip);
    }
  };
  const finish = (scene: THREE.Group, pole: THREE.Group) => {
    parts.forEach((sheets, j) => {
      const mesh = new THREE.Mesh(mergeGeometries(sheets), material);
      (j === 0 ? scene : pole).add(mesh);
      sheets.forEach(p => p.dispose());
    });
  };
  return { print, finish };
}
