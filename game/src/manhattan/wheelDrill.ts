import { ratio } from './column';
import type { Duty } from './duty';
import { button } from './sheet';

// The stripe rotates with the physical column. Count the full angle so a
// stripe that has come back round once is never mistaken for straight ahead.
export class WheelDrill {
  private step = 0;
  private degrees = NaN;
  private practicing = false;
  show(driver: Duty, face: HTMLElement, title: HTMLElement, hint: HTMLElement) {
    const lesson = driver.school;
    const degrees = Math.round((driver.bus.steer * ratio * 180) / Math.PI);
    const practice = !!lesson?.live;
    if (this.degrees === degrees && this.practicing === practice && face.hasAttribute('data-step')) return;
    this.degrees = degrees;
    this.practicing = practice;
    const magnitude = Math.abs(degrees);
    title.textContent = magnitude ? (degrees > 0 ? 'Left' : 'Right') + ' ' + magnitude + '°' : 'Centre · 0°';
    if (!practice) {
      if (face.dataset.step === 'free') return;
      face.dataset.step = 'free';
      hint.textContent = 'Turn the rim · Press the centre for the horn';
      return;
    }
    if (this.step === 0 && degrees >= 90) this.step = 1;
    else if (this.step === 1 && magnitude <= 4) this.step = 2;
    else if (this.step === 2 && degrees <= -90) this.step = 3;
    else if (this.step === 3 && magnitude <= 4) this.step = 4;
    const stage = String(this.step);
    if (face.dataset.step !== stage) face.dataset.step = stage;
    const cue =
      this.step === 0
        ? degrees < -12
          ? 'Centre first, then turn left'
          : 'Turn left to 90° · Stripe at nine'
        : this.step === 2
          ? degrees > 12
            ? 'Centre first, then turn right'
            : 'Turn right to 90° · Stripe at three'
          : this.step === 4
            ? 'Both turns complete · Choose Road to continue'
            : 'Return to centre · Look for 0°';
    if (cue !== hint.textContent) hint.textContent = cue;
  }
}

// Print the same wheel three times, including the index and spoke orientation.
// Inline artwork keeps the exercise available in the network-free edition.
function diagram() {
  const views = [-90, 0, 90]
    .map(
      (angle, index) =>
        `<g transform="translate(${76 + 146 * index} 75)">
    <g transform="rotate(${angle})">
      <circle r="52" fill="#10232c" stroke="#624537" stroke-width="11"/>
      <circle r="52" fill="none" stroke="#bd8c65" stroke-width="1.3"/>
      <path d="M-48 -7 L0 1 L48 -7 M0 0 V48" fill="none" stroke="#e6cd9f" stroke-width="8"/>
      <circle r="16" fill="#0e4951" stroke="#d4ab65" stroke-width="3"/>
      <path d="M-9 2 L0 -4 L9 2 M-8 6 L0 1 L8 6" stroke="#f6d391" fill="none" stroke-width="2"/>
      <path d="M-6 -52 L6 -52" stroke="#fff1cd" stroke-width="12"/>
      <path d="M0 -58V-46" stroke="#bb7952" stroke-width="1.6"/>
    </g>
    <path d="M-4 -67H4L0 -61Z" fill="#a8ddcd"/>
    <text y="81" fill="#ffdf9b" font-size="15" text-anchor="middle" font-weight="bold">${['Left  90°', 'Centre', 'Right  90°'][index]}</text>
  </g>`,
    )
    .join('');
  return `<svg class="cl-map" viewBox="0 0 444 176" role="img" aria-label="The cream stripe points to nine o’clock, twelve and three.">
 <rect width="444" height="176" rx="6" fill="#163641"/>${views}</svg>`;
}

export function wheelBrief() {
  return `<section class="ms-card cl-brief cl-wheel">
  <header><span>Line 13 <i>/</i> Curb school</span><div>${button('back-to-run', 'Dispatch', 'exit')}</div></header>
  <div class="cl-inside">
   <div class="cl-title"><div><p class="ms-label">Parked · No time limit</p><h2>At the wheel</h2></div></div>
   <div class="cl-columns"><div>
    ${diagram()}
    <p class="ms-read">Look for the cream stripe. When the wheels point straight ahead, it sits at twelve o’clock.</p>
   </div>
   <ol>
    <li><b>Left, then centre</b>Follow the rim with your finger or mouse. Turn the stripe to nine o’clock, then let go.</li>
    <li><b>Right, then centre</b>Turn the stripe to three and release. Watch the fingers change grip. Press the W for the horn.</li>
    <li><b>Take the road</b>Choose Road when you’re ready. The bus stays parked for the start of Curb school.</li>
   </ol></div>
   <p class="cl-note">Use a mouse, your fingers, A and D or a controller. Keep turning past a quarter turn to practise the full 3⅓ turns from lock to lock.</p>
   <div class="ms-bottom">${button('learn-wheel', 'Try the wheel', 'arrow', 'ms-yes')}<small>Parking brake set</small></div>
  </div>
 </section>`;
}
