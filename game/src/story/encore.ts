import { printJpeg } from '../core/print';
import { takeHome } from '../core/takeHome';
import { develop, type Darkroom } from '../core/negative';
import { icon, crest } from '../ui/glyphs';
import { stopArt } from '../ui/woodcuts';
import { count, punches } from './duty';
import { endings, type Ending, type Passage } from './route';
import { request, primary, secondary, two } from './buttons';

const routes: Ending[] = ['land', 'roam', 'bridge'];
const plate = { land: 3, roam: 0, bridge: 4 };
const destinations = { land: 'Old Quay', roam: 'On tour', bridge: 'Long Bridge' };
const note = {
  land: 'Keep a place for me on the quay. I’ll be along after the school run.',
  roam: 'Pack something for the pictures. It’s the harbour’s turn to choose.',
  bridge: 'Leave your boots by my back seat. The tide gets in before breakfast.',
};

export function reel(i: number, count: number, actions: string, version?: Ending) {
  const label = version ? 'First light  ·  Alderwick' : '00:13  ·  Central Station';
  const name = version ? endings[version].name : 'The Long Aisle';
  const marks = Array.from(
    { length: count },
    (_, step) => `<i class="${step === i ? 'here' : step < i ? 'punched' : ''}"></i>`,
  ).join('');
  return `<div class="reel ${i === 0 ? 'debut' : ''}">
      <div class="station-ident">${crest}<div><span>${label}</span><h2>${name}</h2></div></div>
      <div class="film-btns">
        <div class="reel-on" aria-label="Scene ${i + 1} of ${count}">${marks}</div>
        ${actions}
      </div>
    </div>`;
}

export function chooseStop(p: Passage) {
  const choices = routes
    .map((key, i) => {
      const locked = key === 'bridge' && !p.all;
      const title = endings[key];
      const visited = p.ends.has(key);
      const left = 10 - p.served.size;
      return request(
        'end:' + key,
        `<div class="proof-line">
      <span>13 &nbsp; / &nbsp; ${two(i + 1)}</span><b>${visited ? 'Seen ' + icon('check') : locked ? 'Locked' : destinations[key]}</b>
      </div><div class="proof-land">${stopArt(plate[key])}</div>
      <div class="fare-tag"><strong>${title.choice}</strong>
      <span>${locked ? `Help ${left === 1 ? 'one more neighbour' : left + ' more neighbours'} to build the bridge.` : title.label}</span></div>
      ${icon('right')}`,
        'fact-card ' + key + (visited ? ' seen' : ''),
        locked,
      );
    })
    .join('');
  return `<section class="junction" aria-labelledby="junction-title">
    <span class="printer-label">${crest} Alderwick &nbsp;·&nbsp; Last stop</span>
    <h2 id="junction-title">Where does this bus go?</h2>
    <p>You can come back to the clock to choose again.</p>
    <div class="futures">${choices}</div>
    ${secondary('walk', icon('left') + ' Visit the town first')}
  </section>`;
}

export function curtainCall(p: Passage, key: Ending) {
  const e = endings[key];
  const items: [string, number, number][] = [
    ['Gifts', p.served.size, 10],
    ['Tickets', p.notes.size, 9],
    ['Lights', p.arches.reduce((a, b) => a + b, 0), 9],
    ['Futures', p.ends.size, 3],
  ];
  return `<section class="farewell" aria-labelledby="outcome">
    <div class="parting">
    <div class="outcome">
      <div class="printer-label">${crest} The End &nbsp;·&nbsp; Line 13</div>
      <h2 id="outcome">${e.name}</h2><p>${e.detail}</p>
      ${request('tab:4','Nell’s round &nbsp; ' + count(punches(p)) + '/13 ' + icon('right'),'read-round')}
    </div>
    <dl>${items.map(([name, n, total]) => `<div class="${n === total ? 'filled' : ''}"><dt>${name}</dt><dd>${n}<small> / ${total}</small></dd></div>`).join('')}</dl>
    </div>
    <footer>
      ${request('title', 'Main menu', 'text-link')}
      ${request('crew', icon('camera') + ' Group photo', 'btn lighter')}
      ${secondary('pick', 'Choose again')}
      ${primary('walk', 'Keep exploring ' + icon('right'))}
    </footer>
  </section>`;
}

export function souvenir() {
  return `<section class="party-print" aria-label="Alderwick Station group photo" hidden>
    <img alt="Pip and the eleven residents of Alderwick at the station, waving goodbye" draggable="false"/>
    <p role="status" hidden>The picture didn’t print. You can try again from the station.</p>
    <footer>${secondary('credits', icon('left') + ' Back') + primary('save-crew', 'Save postcard')}</footer></section>`;
}

// Nina's press leaves a narrow deckle of cream paper just outside the picture.
// Only the scene and the player's journey counts go on the card.
const colour = { land: '#a23e25', roam: '#8e3040', bridge: '#12605f' };

function mark(ctx: CanvasRenderingContext2D, key: Ending, x: number, y: number, r: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.182);
  ctx.scale(r / 100, r / 100);
  ctx.fillStyle = '#ffefc7';
  ctx.strokeStyle = ctx.fillStyle;
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.arc(0, 0, 100, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = ctx.fillStyle = colour[key];
  for (const [radius, weight] of [
    [99, 4],
    [93, 1.65],
    [64, 2.2],
  ]) {
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.lineWidth = weight;
    ctx.stroke();
  }
  ctx.font = '690 19px "Overpass Mono",monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const [bottom, word] of ['ALDERWICK', 'NIGHT POST'].entries()) {
    [...word].forEach((char, i) => {
      ctx.save();
      ctx.rotate((bottom ? -1 : 1) * (i - (word.length - 1) * 0.5) * 0.225);
      ctx.fillText(char, 0, bottom ? 80.5 : -77.5);
      ctx.restore();
    });
  }
  for (const dx of [-79, 79]) {
    ctx.beginPath();
    ctx.arc(dx, 0, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.font = '780 75px Fraunces, Georgia,serif';
  ctx.fillText('13', 0, -3);
  ctx.fillRect(-26, 36, 52, 3);
  ctx.restore();
}

function mount(frame: HTMLCanvasElement, key: Ending, p: Passage) {
  const print = document.createElement('canvas');
  const edge = Math.round(frame.width * 0.024);
  const w = (print.width = frame.width + 2 * edge);
  const h = (print.height = frame.height + edge + Math.round(w * 0.202));
  const pen = print.getContext('2d', { alpha: false });
  if (!pen) return;
  pen.fillStyle = '#fff0cc';
  pen.fillRect(0, 0, w, h);
  pen.lineWidth = 3;
  pen.strokeStyle = '#aa7741';
  pen.strokeRect(9, 9, w - 18, h - 18);
  pen.drawImage(frame, edge, edge);
  const base = frame.height + edge;
  const unit = w / 1600;
  pen.save();
  pen.translate(0, base);
  pen.scale(unit, unit);
  pen.textBaseline = 'alphabetic';
  pen.textAlign = 'left';
  pen.fillStyle = colour[key];
  pen.font = '600 26px "Overpass Mono",monospace';
  pen.fillText('O W L   L I N E   1 3     /     A L D E R W I C K', 50, 56);
  pen.fillStyle = '#142e35';
  pen.font = '730 72px Fraunces,Georgia,serif';
  pen.fillText(endings[key].name, 48, 141, 1250);
  pen.font = '510 32px "Atkinson Next",sans-serif';
  pen.fillText(note[key] + '  — Nell', 50, 204, 1496);
  pen.strokeStyle = '#99734d';
  pen.setLineDash([8, 8]);
  pen.lineWidth = 1.5;
  pen.beginPath();
  pen.moveTo(50, 237);
  pen.lineTo(1550, 237);
  pen.stroke();
  pen.setLineDash([]);
  pen.font = '620 24px "Overpass Mono",monospace';
  pen.fillStyle = colour[key];
  pen.fillText(
    `${two(p.served.size)} GIFTS     ${two(p.notes.size)} TICKETS     ${two(p.arches.reduce((s, t) => s + t, 0))} LIGHTS`,
    50,
    282,
  );
  pen.textAlign = 'right';
  pen.fillText('NINA TOCK   /   PRINT ' + two(routes.indexOf(key) + 1), 1550, 282);
  mark(pen, key, 1410, 5, 115);
  pen.restore();
  return printJpeg(print, 0.955);
}

function portrait(view: HTMLCanvasElement, key: Ending, p: Passage, room?: Darkroom) {
  const source = document.createElement('canvas');
  const ratio = innerWidth / innerHeight,
    tall = ratio < 0.81;
  const paint = source.getContext('2d', { alpha: false });
  if (!paint) return;
  if (room) {
    const { camera } = room;
    const depth = Math.hypot(camera.position.x, camera.position.y - 1.35, camera.position.z + 56.8);
    source.width = tall ? 1200 : 1792;
    source.height = tall ? 1600 : 1120;
    // Compose to the same print gate on wide and square screens.
    // Limit the side crop against the lampwright's extended wings.
    const halfHeight = tall ? 5.64 : 3.72;
    const height = (innerHeight * halfHeight) / (depth * Math.tan((camera.fov * Math.PI) / 360));
    const width = (height * source.width) / source.height;
    const x = innerWidth / 2,
      y = innerHeight / 2 - height * (tall ? 0.111 : 0.049);
    try {
      if (develop(room, { x, y, width, height, depth }, paint, 1.15)) {
        return mount(source, key, p);
      }
    } catch {
      /* The current frame remains available on low-memory devices. */
    }
  }
  const scale = Math.min(1, 1760 / Math.max(view.width, view.height));
  source.width = Math.max(1, Math.round(view.width * scale));
  source.height = Math.max(1, Math.round(view.height * scale));
  paint.drawImage(view, 0, 0, source.width, source.height);
  return mount(source, key, p);
}

export function exposeCrew(host: Element, view: HTMLCanvasElement, key: Ending, p: Passage, room?: Darkroom) {
  const sheet = host.querySelector<HTMLElement>('.party-print[hidden]');
  if (!sheet) return;
  let picture;
  try {
    picture = portrait(view, key, p, room);
  } catch {
    /* Recover if the OS denies pixel access. */
  }
  const img = sheet.querySelector('img')!;
  if (picture && picture.startsWith('data:image/')) {
    img.src = picture;
  } else {
    img.hidden = true;
    sheet.querySelector('p')!.hidden = false;
    sheet.querySelector<HTMLButtonElement>('[data-do=save-crew]')!.hidden = true;
  }
  sheet.hidden = false;
}

export function saveCrew(host: Element, key: Ending) {
  const picture = host.querySelector<HTMLImageElement>('.party-print:not([hidden]) img')?.src;
  if (!picture?.startsWith('data:image/')) return;
  takeHome(`Waypoint-${endings[key].name.replaceAll(' ', '-')}.jpg`, picture);
}
