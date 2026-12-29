import { face } from '../core/bindings';

// A printed cutaway for the fold-out control card. Every press and both
// sticks can be checked without starting a shift. Nothing leaves the tab.
const button = (slot: number, x: number, y: number, w: number, h: number, label = face[slot]) => {
  const size = slot >= 8 && slot <= 9 ? 8 : 10;
  return `<g class="pad-contact" data-pulse="${slot}" transform="translate(${x} ${y})">
    <rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="${Math.min(w, h) / 2}" stroke-width=".93"/>
    <text font-size="${size}" y=".34em" text-anchor="middle">${label}</text></g>`;
};
const stick = (x: number, slot: number) => {
  const index = slot - 10;
  return `<g transform="translate(${x} 107)"><circle r="22" fill="#102e34" stroke="#a0814e" stroke-width="1.1"/>
    <g data-stick="${index}"><circle r="16" fill="#2c6b6d" stroke="#c99a53" stroke-width="1"/>
      ${button(slot, 0, 0, 27, 27, slot === 10 ? 'L' : 'R')}</g></g>`;
};

export const gamepad = `<svg class="handset" viewBox="0 0 300 168" aria-hidden="true">
  <path d="M66 18Q58 19 54 32L38 43Q28 48 22 73L9 131Q3 157 29 160Q41 161 54 148L86 119H214L246 148Q259 161 271 160Q297 157 291 131L278 73Q272 48 262 43L246 32Q242 19 234 18Z" fill="#071f2b" stroke="#ecba71" stroke-width="2"/>
  <path d="M65 30Q33 38 29 65L12 130Q6 153 28 155Q39 156 51 143L84 114H216L249 143Q261 156 272 155Q294 153 288 130L271 65Q267 38 235 30Z" fill="#23565e" stroke="#c59354"/>
  <path d="M32 112l-6 26q0 4 6 3l17-17M268 112l6 26q0 4-6 3l-17-17M58 117l14-13M242 117l-14-13" fill="none" stroke="#539899" stroke-linecap="round" stroke-width="4" opacity=".66"/>
  <g fill="#102d38" stroke="#599193">
    <circle cx="66" cy="72" r="42"/><circle cx="234" cy="72" r="42"/>
    <rect x="117" y="38" width="66" height="26" rx="7" stroke-dasharray="2 3"/>
  </g>
  <g fill="#e6b573">
    <path d="M132 47h8l1 2h-7zm2 4h8l1 2h-7zm2 4h8l1 2h-7zm32-8h-8l-1 2h7zm-2 4h-8l-1 2h7zm-2 4h-8l-1 2h7zM142 43l5 3q3-2 6 0l5-3q0 11-8 15-8-4-8-15"/>
    <circle fill="#193f48" cx="147" cy="50" r="1.5"/><circle fill="#193f48" cx="153" cy="50" r="1.5"/>
  </g>
  ${[6, 7].map((id, i) => button(id, i ? 226 : 74, 9, 37, 14)).join('')}
  ${[4, 5].map((id, i) => button(id, i ? 226 : 74, 25, 60, 14)).join('')}
  ${[8, 9].map((id, i) => button(id, i ? 174 : 126, 77, 33, 14)).join('')}
  ${[0, 1, 2, 3].map((id, i) => button(id, 234 + [0, 22, -22, 0][i], 72 + [22, 0, 0, -22][i], 20, 20)).join('')}
  ${[12, 13, 14, 15].map((id, i) => button(id, 66 + [0, 0, -20, 20][i], 72 + [-20, 20, 0, 0][i], 19, 19)).join('')}
  <circle cx="66" cy="72" r="5" fill="#82b4a4"/>
  ${stick(120, 10)}${stick(180, 11)}
</svg>`;

export class PadReadout {
  private keys: SVGElement[];
  private sticks: SVGElement[];
  constructor(scope: Element) {
    this.keys = Array.from(scope.querySelectorAll<SVGElement>('[data-pulse]'));
    this.sticks = Array.from(scope.querySelectorAll<SVGElement>('[data-stick]'));
  }
  update(values: readonly number[], axes: readonly number[]) {
    for (const k of this.keys) {
      const active = (values[Number(k.dataset.pulse)] ?? 0) > 0.25;
      if (active !== k.classList.contains('live')) k.classList.toggle('live', active);
    }
    this.sticks.forEach((s, i) => {
      const t = 'translate(' + Math.round(axes[i * 2] * 9) + ' ' + Math.round(axes[i * 2 + 1] * 9) + ')';
      if (s.getAttribute('transform') !== t) s.setAttribute('transform', t);
    });
  }
}
