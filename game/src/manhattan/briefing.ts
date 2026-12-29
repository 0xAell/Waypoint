import type { Service } from './line';
import { button } from './sheet';
import { skies } from './district';
import { highWater } from './firstCall';
import './briefing.css';

// Paper route card folded open at the curb practice diagram.
function layout() {
  const vehicle = (x: number, y: number, at: number) => `<g transform="translate(${x} ${y})">
   <rect x="2" y="3" width="110" height="25" rx="5" fill="#07172759"/>
   <rect width="110" height="25" rx="4" fill="${at === 2 ? '#ffc94e' : '#fff0c8'}" stroke="#102f3a" stroke-width="1.5"/>
   <path d="M102 3q6 -1 5 19h-4Z M3 4h3v17H3Z M8 2h84v2H8Z M8 21h84v2H8Z" fill="#163745"/>
   <path d="M14 5v15h28v-15Z M71 7v11h13v-11Z" fill="none" stroke="#163745" stroke-width="1.2"/>
   <path d="M16 9h23M16 12h23M16 15h23" stroke="#163745" stroke-width="1"/>
   <circle r="3" cx="77" cy="12.5" fill="#163745"/>
  </g>`;
  const stops = [
    [213, 32, 0],
    [53, 83, 1],
    [293, 134, 2],
  ];
  return `<svg class="cl-map" viewBox="0 0 444 176" role="img" aria-label="Three passes in the same curb lane. A, front on the gold line. B, rear on the gold line. C, right front door at the stop.">
 <rect width="444" height="176" rx="5" fill="#173744"/>
 <g font-family="monospace" fill="#ffefc1" font-size="12" font-weight="700"><text x="16" y="19">5 AVE</text><text x="330" y="19">DOWNTOWN →</text></g>
 <g fill="#ffffff0b"><rect y="25" width="444" height="39"/><rect y="128" width="444" height="39"/></g>
 <path d="M10 70H435M10 121H435" stroke="#bbd8d4" opacity=".38" stroke-dasharray="13 6"/>
 <path d="M128 44H195m-7-7 7 7-7 7M234 95H176m7-7-7 7 7 7M91 146H277m-7-7 7 7-7 7" stroke="#90dcc4" fill="none" stroke-width="3"/>
 <path d="M324 28V61M52 79V112" stroke="#ffc94e" stroke-width="4"/>
 <path d="M391 161v10" stroke="#b2e8e1" stroke-width="4"/>
 <circle cx="391" cy="161" r="6" stroke="#fff3cc" fill="#1477a6" stroke-width="2"/>
 ${stops.map(([x, y, i]) => vehicle(x, y, i) + `<text x="15" y="${y + 18}" fill="#ffc94e" font-family="monospace" font-weight="700" font-size="16">${'ABC'[i]}</text>`).join('')}
 </svg>`;
}

export function briefing(line: Service, sky: number) {
  const best = highWater();
  return `<section class="ms-card cl-brief">
   <header><span>Line 13 <i>/</i> Training</span><div>${button('back-to-run', 'Dispatch', 'exit')}</div></header>
   <div class="cl-inside">
    <div class="cl-title"><div><p class="ms-label">${line.code} · ${skies[sky].name} · ${line.calls[0].sign}</p><h2>Curb school</h2></div>
       <div class="cl-limit">MAX<strong>5</strong>MPH</div>
    </div>
    <div class="cl-columns"><div>
     ${layout()}
     <p class="ms-read">Use <b>3</b> to start. Hold <b>Space</b> for one second and release. Select <b>6</b> for drive. Hold <b>S</b> and press <b>T</b> to release the parking brake.</p>
     <p class="ms-read">Use <b>Shift + W</b> to creep and <b>S</b> to brake. On touch use <b>Cab</b> to start, then the <b>R</b> and <b>D</b> switches above the pedals.</p>
    </div>
    <ol>
     <li><b>Front bumper</b>Brake on the first gold line and hold for a moment. Stay off the cones.</li>
     <li><b>Rear bumper</b>Check both mirrors with <strong>[</strong> and <strong>]</strong> or drag to look. Hold the brake and select <strong>4</strong> for reverse. Back up to the second line.</li>
     <li><b>First pickup</b>Select <strong>6</strong> and signal right with <strong>2</strong>. Stop at the pole. Open the doors with <strong>E</strong> to start your regular shift.</li>
    </ol></div>
    <p class="cl-note">Driving aids resume at pickup. Stop and press <b>R</b> to retry the exercise. Handing over to Mr. March ends the lesson.</p>
    <div class="ms-bottom">${button('learn', 'Start practice', 'arrow', 'ms-yes')}${button('wheel-brief', 'Wheel drill')}<small>${best ? 'Best ' + best + ' / 100' : 'No time limit'}</small></div>
   </div>
  </section>`;
}
