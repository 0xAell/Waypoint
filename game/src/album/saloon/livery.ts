import { Rng } from '../../core/math';

type Ink = CanvasRenderingContext2D;

// The paper roller, printed shield and enamel below it belong to the
// passenger set. At the wheel there is only the dark ground and the text.
export const print = {
  ink: '#271b16',
  sepia: '#543b2a',
  claret: '#612a26',
  paper: '#fff1d6',
  brass: '#f6cc89',
  mint: '#c3e3d6',
  voice: '#a7e4d4',
};

let roller: HTMLCanvasElement | undefined;

/** Fixed fibres in the blind, never generated again when the words change.
 * Cache just these 106 rows. Neither screen needs a second GPU texture. */
function blind() {
  if (roller) return roller;
  const sheet = document.createElement('canvas');
  sheet.width = 1440;
  sheet.height = 106;
  const g = sheet.getContext('2d', { willReadFrequently: true })!;
  const roll = g.createLinearGradient(0, 0, 0, 106);
  roll.addColorStop(0, '#957253');
  roll.addColorStop(0.12, '#d2b78c');
  roll.addColorStop(0.46, '#efdbb4');
  roll.addColorStop(0.84, '#e5cda4');
  roll.addColorStop(1, '#b39064');
  g.fillStyle = roll;
  g.fillRect(0, 0, sheet.width, sheet.height);

  const fibre = new Rng(1913);
  for (const tone of ['#6d402012', '#fff6d71f']) {
    g.fillStyle = tone;
    for (let i = 0; i < 480; i++) {
      g.fillRect(fibre.int(0, 1439), fibre.int(0, 105), fibre.int(2, 13), fibre.int(1, 2));
    }
  }
  // A slim return at each end and a separate field for the clock.
  g.fillStyle = '#76482780';
  for (const x of [22, 1415]) {
    g.fillRect(x, 0, 3, sheet.height);
    for (let i = 0; i < 5; i++) g.fillRect(x < 720 ? 7 : 1426, 11 + i * 20, 7, 6);
  }
  g.fillRect(1029, 21, 2, 68);
  g.fillStyle = '#fff3ce99';
  g.fillRect(1031, 21, 2, 68);

  // Clipped corners suggest an interchangeable line plate in a brass slip.
  g.fillStyle = print.claret;
  g.strokeStyle = '#d2a86d';
  g.lineWidth = 2;
  for (const d of [0, 5]) {
    const l = 48 + d, r = 178 - d, t = 17 + d, b = 94 - d, cut = 12 - d * 0.6;
    g.beginPath();
    g.moveTo(l + cut, t);
    g.lineTo(r - cut, t);
    g.lineTo(r, t + cut);
    g.lineTo(r, b - cut);
    g.lineTo(r - cut, b);
    g.lineTo(l + cut, b);
    g.lineTo(l, b - cut);
    g.lineTo(l, t + cut);
    g.closePath();
    if (d) g.stroke();
    else g.fill();
  }
  return (roller = sheet);
}

export function ground(g: Ink, compact: boolean) {
  g.textBaseline = 'middle';
  const field = g.createLinearGradient(0, 0, 0, 600);
  field.addColorStop(0, '#100f0f');
  field.addColorStop(0.24, '#211815');
  field.addColorStop(0.54, '#181617');
  field.addColorStop(1, '#0f1515');
  g.fillStyle = field;
  g.fillRect(0, 0, 1440, 600);
  if (compact) return;
  g.drawImage(blind(), 0, 0);
  // Narrow rubbed lines on the ends, clear of the 1,320 px type bed.
  const pin = g.createLinearGradient(0, 135, 0, 500);
  pin.addColorStop(0, '#a5764200');
  pin.addColorStop(0.5, '#a5764282');
  pin.addColorStop(1, '#a5764200');
  g.fillStyle = pin;
  for (const x of [22, 1415]) g.fillRect(x, 135, 3, 365);
  const enamel = g.createLinearGradient(0, 504, 0, 600);
  enamel.addColorStop(0, '#24443c');
  enamel.addColorStop(0.12, '#173830');
  enamel.addColorStop(1, '#102923');
  g.fillStyle = enamel;
  g.fillRect(0, 504, 1440, 96);
  g.fillStyle = '#9d7849';
  g.fillRect(0, 502, 1440, 3);
}
