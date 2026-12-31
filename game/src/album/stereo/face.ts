import type { Deck } from './deck';
import { dialCentre } from './turn';
import { arm } from './changer';
import { paperLabel } from './platen';
import type { AlbumFrame } from '../types';
import { byNumber } from '../../waypoint/radio';
import { banks, bankFor, labelFor, pressingFor } from './codes';

type Ink = CanvasRenderingContext2D;
type Colour = string | CanvasGradient;
const pi = Math.PI,
  turn = 2 * pi,
  cx = 336,
  shoulder = 335;
export const keys = banks + '123456789';
// The artwork and the three hinged rows use the same registration marks.
export const titleSlots = Array.from({length:9},(_,i)=>({
  x: 110 + 152 * (i % 3), y: 464 + 50 * Math.floor(i / 3),
}));
export const faceWidth = 672,
  faceHeight = 1060;
const brass = ['#36211b', '#b57336', '#fae7a9', '#fff7d2', '#8e511e', '#492718', '#e0aa65', '#572715'];
const nickel = ['#34231c', '#a7bab0', '#fff4cb', '#ffffed', '#685f55', '#342529', '#eed6a2', '#83603d'];
const cherry = ['#401113', '#a62d21', '#ff8e60', '#c73b22', '#721618', '#441114'];
const opal = ['#932e12', '#ff9738', '#ffd774', '#fffccd', '#fff5ac', '#ffb147', '#b64919'];
const jade = ['#163e3b', '#3b9d90', '#a3ffdc', '#eeffee', '#7af5c4', '#30847b', '#224842'];
const wood = ['#231613', '#6e3020', '#a44123', '#46201b', '#742b18', '#351916'];

function sheet() {
  const c = document.createElement('canvas');
  c.width = faceWidth;
  c.height = faceHeight;
  return c;
}
function metal(g: Ink, x: number, y: number, w: number, h: number, colors: string[]) {
  const gradient = g.createLinearGradient(x, y, x + w, y + h);
  colors.forEach((v, i) => gradient.addColorStop(i / Math.max(1, colors.length - 1), v));
  return gradient;
}
function block(g: Ink, x: number, y: number, w: number, h: number, r: number, fill: Colour) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.fillStyle = fill;
  g.fill();
}
function disk(g: Ink, x: number, y: number, r: number, fill: Colour) {
  g.beginPath();
  g.arc(x, y, r, 0, turn);
  g.fillStyle = fill;
  g.fill();
}
function stroke(g: Ink, path: Path2D, w: number, color: Colour) {
  g.strokeStyle = color;
  g.lineWidth = w;
  g.stroke(path);
}
function text(g: Ink, x: number, y: number, str: string, font: string, fill: Colour, max = 400) {
  g.textBaseline = 'middle';
  g.textAlign = 'center';
  g.fillStyle = fill;
  g.font = font;
  g.fillText(str, x, y, max);
}
function arch(g: Ink, r: number, w: number, to: number, colors: string[]) {
  const path = new Path2D();
  path.moveTo(cx - r, to);
  path.arc(cx, shoulder, r, pi, 2 * pi);
  path.lineTo(cx + r, to);
  // Nested, concentric cuts keep the rolled edge lit continuously around the crown.
  colors.forEach((s, i) => stroke(g, path, w - i * ((w - 1) / colors.length), s));
}
function bolt(g: Ink, x: number, y: number, size: number) {
  disk(g, x, y, size + 1, '#211615');
  disk(g, x, y, size, metal(g, x - size, y - size, size, size * 2, nickel));
  block(g, x - size * 0.68, y - 1, size * 1.36, 2, 1, '#281f18');
}
function horn(g: Ink) {
  const mesh = metal(g, 130, 702, 442, 281, [
    '#211313',
    '#692420',
    '#d84824',
    '#f29a43',
    '#b43518',
    '#571822',
    '#2a1511',
  ]);
  block(g, 103, 684, 466, 332, 82, '#200e0c');
  block(g, 109, 690, 454, 318, 80, metal(g, 109, 689, 380, 210, brass));
  g.save();
  g.beginPath();
  g.roundRect(121, 704, 430, 290, 66);
  g.clip();
  g.fillStyle = mesh;
  g.fillRect(121, 704, 430, 290);
  for (let y = 699; y < 1000; y += 7)
    for (let x = 120 + (y % 2) * 3; x < 553; x += 7) disk(g, x, y, 2.35, '#1b100db5');
  const grille = new Path2D();
  for (let x = -140; x < 577; x += 43) {
    grille.moveTo(x, 702);
    grille.lineTo(x + 233, 1000);
    grille.moveTo(x + 233, 702);
    grille.lineTo(x, 1000);
  }
  stroke(g, grille, 8, '#2b1310');
  stroke(g, grille, 4.5, metal(g, 130, 704, 403, 235, brass));
  stroke(g, grille, 1, '#ffeabc');
  for (const d of [-1, 1])
    for (let i = 0; i < 3; i++) {
      const x = cx + d * (155 + i * 24) - 9;
      block(g, x, 694, 18, 323, 9, metal(g, x, 0, 19, 0, brass));
    }
  g.restore();
  for (let i = 0; i < 5; i++) {
    const w = 360 - 38 * i;
    block(g, cx - w / 2, 804 + 16 * i, w, 13, 6, metal(g, 0, 804 + 16 * i, 0, 13, nickel));
  }
  const spear = new Path2D('M336 705 Q349 802 389 824 Q345 865 336 982 Q327 865 283 824 Q323 802 336 705Z');
  stroke(g, spear, 13, '#491918');
  stroke(g, spear, 9, metal(g, 283, 0, 107, 0, brass));
  g.fillStyle = '#96251b';
  g.fill(spear);
  disk(g, cx, 840, 63, '#251615');
  disk(g, cx, 840, 60, metal(g, 302, 790, 52, 108, nickel));
  disk(g, cx, 840, 50, '#112827');
  disk(g, cx, 840, 45, metal(g, 318, 795, 17, 90, ['#3e9d88', '#125053', '#0c292d']));
  text(g, cx, 844, 'W', 'italic 900 64px Georgia,serif', '#ffdd90');
  for (const d of [-1, 1]) bolt(g, cx + d * 42, 840, 4);
}
function trim(g: Ink) {
  for (const side of [-1, 1]) {
    const x = cx + side * 277;
    for (const y of [321, 350, 500, 647, 673, 906, 946]) {
      block(g, x - 47, y - 3, 94, 22, 6, '#3c2119');
      block(g, x - 45, y, 90, 16, 4, metal(g, x - 45, 0, 90, 0, nickel));
      block(g, x - 43, y + 2, 86, 2, 1, '#ffffe4b0');
    }
    for (let i = 0; i < 7; i++) {
      const y = 521 + i * 16,
        w = 89 + 11 * Math.sin((i * pi) / 6);
      block(g, x - w / 2, y, w, 18, 4, metal(g, x - w / 2, 0, w, 0, cherry));
      block(g, x - w / 2 - 2, y, w + 4, 6, 3, metal(g, x - w / 2, 0, w, 0, nickel));
    }
    for (const y of [416, 788]) {
      const tall = y === 416 ? 64 : 90;
      const sp = new Path2D();
      sp.moveTo(x, y - tall);
      sp.lineTo(x + 24, y);
      sp.lineTo(x, y + tall);
      sp.lineTo(x - 24, y);
      sp.closePath();
      stroke(g, sp, 11, '#4e2117');
      stroke(g, sp, 8, metal(g, x - 23, 0, 46, 0, nickel));
      g.fillStyle = metal(g, x - 21, 0, 42, 0, cherry);
      g.fill(sp);
      disk(g, x, y, 13, '#582417');
      disk(g, x, y, 10, '#ffdb8a');
      disk(g, x - 3, y - 4, 4, '#fffce3');
    }
  }
  for (const y of [965, 989, 1017, 1043]) {
    const width = y < 1017 ? 609 : 656;
    block(g, cx - width / 2, y - 4, width, 21, 6, metal(g, 0, y - 4, 0, 21, y === 989 ? wood : brass));
    block(g, cx - width / 2 + 11, y, width - 22, 2, 1, '#fff5cfa8');
  }
}
function cabinet() {
  const c = sheet(),
    g = c.getContext('2d')!;
  const shell = new Path2D();
  shell.moveTo(8, 1021);
  shell.lineTo(8, shoulder);
  shell.arc(cx, shoulder, 328, pi, turn);
  shell.lineTo(664, 1021);
  shell.closePath();
  g.fillStyle = metal(g, 0, 0, faceWidth, 0, wood);
  g.fill(shell);
  g.save();
  g.clip(shell);
  for (let i = 0; i < 123; i++) {
    const v = 0.31 + 0.56 * Math.sin(i * 3.4);
    const grain = new Path2D();
    grain.moveTo(4 + i * 5.5, 0);
    grain.bezierCurveTo(i * 5.5 + 33 * v, 400, i * 5.5 - 31 * v, 612, i * 5.5 + 10, 1031);
    stroke(g, grain, i % 4 === 0 ? 3 : 1, '#ffb47a24');
  }
  g.restore();
  arch(g, 318, 22, 973, brass);
  arch(g, 276, 69, 970, opal);
  arch(g, 276, 16, 967, ['#fff3a1', '#fffed4', '#fffadb']);
  arch(g, 239, 13, 958, nickel);
  arch(g, 222, 27, 946, jade);
  arch(g, 203, 16, 940, brass);
  arch(g, 190, 14, 658, cherry);
  // Ruby keystones and the stamped nickel clips protecting the tubes.
  for (let i = -4; i <= 4; i++) {
    g.save();
    g.translate(cx, shoulder);
    g.rotate((i * pi) / 10);
    const w = i % 2 ? 18 : 34;
    block(g, -w / 2 - 2, -324, w + 4, 117, 6, '#341a11');
    block(g, -w / 2, -322, w, 114, 5, metal(g, -w / 2, 0, w, 0, nickel));
    if (i % 2 === 0) {
      block(g, -11, -300, 22, 65, 9, metal(g, -11, 0, 22, 0, cherry));
      bolt(g, 0, -311, 5);
    }
    g.restore();
  }
  disk(g, cx, shoulder, 191, '#1c1817');
  disk(g, cx, shoulder, 184, metal(g, 260, 135, 153, 371, ['#121f25', '#345653', '#142629', '#090c12', '#0c1514']));
  horn(g);
  trim(g);
  for (const [x, y, w, h, s] of [
    [74, 432, 524, 263, brass],
    [85, 443, 502, 241, wood],
    [95, 452, 482, 174, nickel],
    [102, 458, 468, 160, ['#38241d']],
  ] as const) {
    block(g, x, y, w, h, 16, metal(g, x, y, w, h, [...s]));
  }
  for (const x of [88, 584]) for (const y of [452, 675]) bolt(g, x, y, 6);
  block(g, 100, 632, 472, 48, 10, '#110f0d');
  for (const x of [86,586]){
    block(g,x-15,629,30,44,4,metal(g,x-15,0,30,0,nickel));
    block(g,x-11,634,22,34,3,'#5a241a');
    text(g,x,651,x<cx?'‹':'›','bold 28px Georgia,serif','#ffedbd');
  }
  for (let i = 0; i < keys.length; i++) {
    const x = 114 + i * 23.5;
    block(g, x, 638, 20, 35, 3, metal(g, x, 635, 0, 42, ['#ac875e', '#fff7ce', '#ffdf9e', '#835028']));
    text(g, x + 10, 656, keys[i], 'bold 15px monospace', '#48221c');
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const w = 139 - i * 19;
      block(g, cx + (side === 1 ? 63 : -63 - w), 410 + i * 12, w, 9, 4, metal(g, 0, 410 + i * 12, 0, 9, nickel));
    }
  }
  block(g, 243, 392, 186, 54, 17, metal(g, 243, 0, 186, 0, nickel));
  block(g, 250, 398, 172, 41, 12, '#84201c');
  text(g, cx, 421, 'Waypoint', 'italic bold 35px Georgia,serif', '#ffedbd', 158);
  return c;
}

function titles(g: Ink, n: number, bank: string) {
  const row = bankFor(pressingFor(bank + '1') ?? n);
  for (let i = 0; i < 9; i++) {
    const song = row[i],
      {x, y} = titleSlots[i];
    const active = song === n,
      record = byNumber.get(song);
    if (active) {
      g.save();
      g.shadowColor = '#ffcd61';
      g.shadowBlur = 19;
      block(g, x - 2, y - 2, 148, 48, 3, '#ffc64a');
      g.restore();
    }
    block(
      g,
      x,
      y,
      144,
      44,
      2,
      metal(g, 0, y, 0, 44, active ? ['#ffd265', '#ffffbc', '#ffce5c'] : ['#cda678', '#fff0ce', '#e3be8b']),
    );
    block(g, x + 2, y + 3, 28, 38, 2, active ? '#981d14' : '#1a4946');
    if (!record) continue;
    text(g, x + 16, y + 23, labelFor(song), '900 17px monospace', '#fff5be');
    text(g, x + 87, y + 15, record.titleEn, '700 14px Georgia,serif', '#401712', 106);
    block(g, x + 36, y + 24, 101, 1, 0, '#c26748');
    text(g, x + 87, y + 33, record.artist, 'bold 10px sans-serif', '#532c21', 104);
  }
  for (const key of bank || labelFor(n)) {
    const index = keys.indexOf(key);
    if (index < 0) continue;
    const x = 114 + index * 23.5;
    block(g, x, 640, 20, 32, 3, metal(g, x, 638, 0, 40, opal));
    text(g, x + 10, 657, key, 'bold 15px monospace', '#411d15');
  }
}
function vinyl(g: Ink, n: number, angle: number, progress: number, lift: number, deck?: Deck) {
  const state=deck?.state;
  const mm = dialCentre.radius / 148;
  g.save();
  g.translate(dialCentre.x,dialCentre.y);
  disk(g, 0, 0, 117, metal(g, -23, -117, 10, 234, nickel));
  disk(g, 0, 0, 112, '#0d0d12');
  if (deck && state) {
    // Roll the pressing down to its magazine before the next one rises.
    // The glass always follows the cam in the cabinet at our feet.
    disk(g,0,0,106,'#233034');
    for (let i=0;i<12;i++) {
      g.strokeStyle=i%4 ? '#344246' : '#946740';
      g.lineWidth=.82;
      g.beginPath();g.arc(0,0,(66+5.9*i)*mm,0,turn);g.stroke();
    }
    if (state.number>0 && state.carriage>.001) {
      g.save();
      g.translate(0,mm*368*(1-state.carriage));
      g.beginPath();g.arc(0,0,109,0,turn);g.clip();
      g.drawImage(deck.cut,-109,-109,218,218);
      g.rotate(-state.spin);
      g.beginPath();g.arc(0,0,41,0,turn);g.clip();
      g.drawImage(deck.labelArt,-41,-41,82,82);
      g.restore();
    }
  } else {
    disk(g, 0, 0, 109, metal(g, -100,-65,197,124, ['#191720','#080916','#232534','#14111c','#0c0c17']));
    for (let i = 48; i < 109; i += 3) {
      g.strokeStyle = i % 5 === 0 ? '#c4d5ee52' : '#b5c1d721';
      g.lineWidth = 1;
      g.beginPath();g.arc(0,0,i,0,turn);g.stroke();
    }
    g.save();
    g.rotate(angle);
    g.scale(41/192,41/192);
    paperLabel(g,n);
    g.restore();
  }
  const spindle=state?.pin??1;
  disk(g,0,0,12,'#1b100b');
  if(spindle>.02) {
    disk(g, 0, 0, spindle*11, metal(g, -7, -9, 15, 18, nickel));
    disk(g, 0, 0, spindle*5, '#201812');
    disk(g, -2, -2, spindle*2.8, '#fff8d8');
  }
  block(g, -152, -16, 50, 39, 5, metal(g, -152, 0, 50, 0, brass));
  block(g, -148, -12, 42, 31, 2, '#132522');
  text(g, -127, 5, labelFor(state?.number ?? n), 'bold 25px monospace', '#ffe295');

  const pivotX=arm.x*mm*1000,pivotY=-arm.y*mm*1000;
  g.save();
  g.translate(pivotX,pivotY);
  g.rotate(state ? -state.angle : 1.92+.58*progress-lift*(.58*progress+.53));
  g.scale(mm,mm);
  const tube = new Path2D();
  tube.moveTo(0,0);
  tube.lineTo(73,-13);
  tube.lineTo(107,-3);
  tube.lineTo(124,0);
  g.lineJoin='round';
  const air=state?.lift??lift;
  g.shadowColor='#080606dd';g.shadowOffsetX=2+air*2;g.shadowOffsetY=3+air*3;g.shadowBlur=3+air*3;
  stroke(g,tube,15,'#462310');
  g.shadowBlur=0;g.shadowColor='transparent';
  stroke(g,tube,11,'#f4daa1');
  stroke(g,tube,4,'#ffffef');
  g.translate(117,0);
  g.rotate(.166);
  block(g,-21,-12,40,26,3,metal(g,-18,0,35,12,brass));
  block(g,-15,-11,29,21,2,'#ffead3');
  for(let j=0;j<3;j++)block(g,-10+j*6,-7,2,14,1,'#995b3b');
  block(g,11,-12,10,26,1,'#c33521');
  g.restore();
  disk(g,pivotX,pivotY,15,metal(g,109,-48,25,31,nickel));
  bolt(g,pivotX,pivotY,6);
  // Reflection in the curved glass in front of the record, clear of the label.
  const reflection = new Path2D(
    'M-147 -4 Q-122 -130 -16 -125 Q-108 -97 -147 -4 M-97 -74 Q-31 -135 59 -103 Q-39 -111 -97 -74',
  );
  g.fillStyle = '#fff6ce54';
  g.fill(reflection);
  g.restore();
}

/** The selector and the cabinet share one face. The static metalwork and
 * printed cards are cached. Only the record follows the audio clock. */
export class StereoFace {
  readonly canvas = sheet();
  private readonly g = this.canvas.getContext('2d')!;
  private readonly base = cabinet();
  private number = -1;
  private cueTime?:number;
  get cueAt(){return this.cueTime}
  private quiet=false;
  get still(){return this.quiet}
  cue(time?:number) { this.cueTime=time; }
  private tick = -1;
  private inGlass = false;
  private bank = '';
  get selection(){return this.bank || labelFor(this.number)}
  private changed = false;
  // Changing letters turns the paper strips without restarting the record.
  browse(bank: string) {
    if (this.bank === bank) return;
    this.bank = bank;
    this.changed = true;
    if (this.number < 0) return;
    this.g.drawImage(this.base, 90, 450, 492, 226, 90, 450, 492, 226);
    titles(this.g, this.number, this.bank);
  }
  paint(frame: AlbumFrame | null, reduced: boolean, visible = true, deck?: Deck) {
    const n = frame?.number ?? 0;
    this.quiet=reduced;
    const cue=this.cueTime;
    const time = cue ?? frame?.time ?? 0;
    const rate=cue!==undefined || this.canvas.closest?.('dialog[open]') ? 24 : 12;
    const tick = !visible || (reduced && cue===undefined) ? 0 : Math.floor(time*rate)*(24/rate);
    const paperChanged = this.changed;
    this.changed = false;
    const reprint=n!==this.number || paperChanged;
    const moving=visible && deck && (!deck.state.docked || deck.state.lift>0 || !this.inGlass);
    this.inGlass = !!deck;
    if (n === this.number && tick === this.tick && !moving) return paperChanged;
    const g = this.g;
    if (n !== this.number) {
      g.clearRect(0, 0, faceWidth, faceHeight);
      g.drawImage(this.base, 0, 0);
      titles(g, n, this.bank);
    } else {
      g.drawImage(this.base, 165, 167, 340, 224, 165, 167, 340, 224);
    }
    this.tick = tick;
    this.number = n;
    // '45' is the speed of the turntable, independent of rendering cadence.
    g.save();
    g.beginPath();
    g.rect(165, 167, 340, 225);
    g.clip();
    const drop=Math.max(0,1 - Math.min(time, (frame?.duration??0)-time)/.78);
    const lift=reduced?0:drop*drop*(3-2*drop);
    vinyl(g, n, (tick / 24) * turn * .75,
      cue!==undefined && frame?.duration ? cue/frame.duration : reduced ? 0 : (frame?.progress ?? 0), lift, deck);
    g.restore();
    // The enlarged window is never sampled by the GPU. Only upload
    // changes to the lettering visible on the physical cabinet.
    return reprint;
  }
}
