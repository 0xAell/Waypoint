import { bindings, type Context } from '../core/bindings';
import { icon } from './glyphs';
import { stopMark } from './woodcuts';

type Mode = 'city' | 'story' | 'night' | 'road';
const modes: Mode[] = ['city','story', 'night', 'road'];
const titles = { city: 'Manhattan', story: 'The Long Aisle', night: 'Night shift', road: 'Free drive' };
const art = { city:5,story: 0, night: 1, road: 4 };
function postcard(mode: Mode) {
  if(mode==='city'){
    const skyline=Array.from({length:17},(_,i)=>{
      const height=22+(i*39%53)
      return `<path fill="${i%3===1?'#805949':i%3===2?'#bf855c':'#475f63'}" d="M${i*17} 80v-${height}h17v${height}Z"/><path stroke="#efce91" stroke-width="4" stroke-dasharray="3 4" d="M${i*17+5} 76V${85-height}M${i*17+11} 76V${85-height}"/>`
    }).join('')
    return `<svg class="route-block" viewBox="0 0 280 104" aria-hidden="true"><rect width="280" height="100" fill="#97c2cb"/><circle cx="222" cy="19" r="13" fill="#ffedb1"/>${skyline}
    <path d="M0 72H280V86H0Z" fill="#c5b899"/><path d="M0 86H280V104H0Z" fill="#3d4856"/>
    <path stroke="#efe3c9" stroke-width="2.2" stroke-dasharray="22 9" d="M0 98H280"/>
    <path fill="#2d5342" d="M0 38Q16 33 29 60Q55 33 76 61L110 75H0Z"/>
    <path d="M85 89V46Q85 41 91 41H193Q199 41 199 48V89Z" fill="#f0e4bd"/><path d="M85 74H199V87H85Z" fill="#21526a"/>
    <path stroke="#122c3a" stroke-width="15" stroke-dasharray="14 4" d="M96 63H188"/><path fill="#192c36" d="M88 46H117V54H88ZM88 56H97V84H88Z"/><path stroke="#f7a960" stroke-dasharray="7 3" stroke-width="3" d="M92 50H112"/>
    <circle cx="111" cy="86" r="9" fill="#172635"/><circle cx="179" cy="86" r="9" fill="#172635"/><path stroke="#c7d2d3" stroke-width="6" d="M108 86h6m62 0h6"/>
    <path stroke="#282334" stroke-width="4" d="M242 90V16h-28"/><rect width="16" height="33" x="210" y="14" rx="4" fill="#d89838"/><circle cx="218" cy="40" r="4" fill="#7cffe2"/></svg>`
  }
  const night = mode === 'night';
  const sun = night ? 202 : mode === 'road' ? 81 : 219;
  const sky = night ? '#184753' : mode === 'road' ? '#91c3bb' : '#ffcb75';
  const hill = night ? '#377679' : mode === 'road' ? '#5d8a78' : '#cd7748';
  const shadow = night ? '#122c3a' : '#305559';
  return `<svg viewBox="0 0 280 104" aria-hidden="true" class="route-block">
   <rect width="280" height="104" fill="${sky}"/>
   <circle cx="${sun}" cy="39" r="24" fill="#fff2c9"/>
   ${night ? '<path d="M22 31h6m-3-3v6m48-20h6m-3-3v6m166 8h6m-3-3v6m-78-22h6m-3-3v6" stroke="#ffe1aa" stroke-width="2"/>' : '<path d="M18 22h32m-9-6h22m176 17h30M88 31h19" stroke="#ffedcc" stroke-linecap="round" stroke-width="4"/>'}
   <path d="M0 25L22 30L76 65L103 42L181 74L261 24L280 25V104H0Z" fill="${hill}"/>
   <path d="M0 68L27 47L96 85L213 58L237 68L280 47V104H0Z" fill="${shadow}"/>
   <path d="M0 84Q69 72 140 80T280 78V104H0Z" fill="${mode === 'road' ? '#478588' : '#b98752'}"/>
   <path d="M0 94H111M171 94H280" stroke="#f3d69a" stroke-dasharray="16 6" stroke-width="2.5"/>
   <g transform="translate(75,0) scale(1.08)">${stopMark(art[mode])}</g>
   <g transform="translate(${mode === 'road' ? 189 : 19} 62)" stroke="#153a43" stroke-width="2.2" stroke-linejoin="round">
    <rect width="66" height="26" rx="5" fill="#ab3b25"/>
    <rect x="2" y="2" width="62" height="14" rx="2" fill="#ffe4a5"/>
    <path d="M13 4V15M23 4V15M33 4V15M43 4V15M55 4V24M47 16V24"/>
    <path d="M4 21H41M61 21H64" stroke="#ffd785"/>
    <circle cx="13" cy="26" r="5" fill="#715446"/><circle cx="54" cy="26" r="5" fill="#715446"/>
   </g>
  </svg>`;
}

type Tip = [string, string];
type Binding = [string, string, Context?];
function topic(mode: Mode, touch: boolean) {
  const k = (key: string, name: string, c: Context = 'road') =>
    touch ? '<strong>' + name + '</strong>' : bindings.cap(key, c);
  const sets: Record<Mode, { label: string; steps: Tip[]; keys: Binding[] }> = {
    city: {
      label:'Your first run on Fifth',
      steps:[
        ['Sign on','Choose 13M, Museum Mile, and an afternoon shift. Pre-trip lets you inspect the bus before boarding. Leave steering assist on. For a practice run, turn on the pedal coach as well.'],
        ['Serve the first stop',`Press ${k('E','Doors')} at Reservoir walk, then press again. The bus kneels. It waits until everyone has cleared the doors before it moves.`],
        ['Ease away',`Check the left mirror. Hold ${k('W','Drive')} to accelerate. With the coach on, keep holding to brake for traffic, signals and stops. You still work the doors. Without it, use ${k('S','Brake')} early and gently.`],
        ['Line up', 'Signal right and ease into the stop. Bring both doors parallel to the curb. Use the distance and gap on the dash. An early arrival is a chance to wait for the timetable.'],
        ['Take care of the people aboard', `Watch for a passenger who needs a reminder. If a note turns up, park before reading. Open ${k('P','Pause')} to review the stop list. After boarding at stop two, Dispatch can bring you back.`],
        ['Let Mr. March drive', `Press ${k('B','Hand over')} to stand up, even on the move. Walk the aisle and listen. Press it again to take the wheel. To step outside, press ${k('Q','Next stop')}. He will pull in and wait for you.`],
        ['Take a walk', `Use ${k('Z','Guide')} for a street guide, ${k('R','Walk back')} for a walk back to the bus and ${k('E','Board')} at the front step. Open ${k('Slash','Pocket camera')} to save a view.`],
        ['Choose your shift', 'In Dispatch, By request serves riders who hail you or ask to get off. Open Journey and pick Water main for a work zone. For a quiet view from the back, try Ride along.'],
      ],
      keys:[['W','Accelerate'],['S','Brake · reverse at rest'],['AD','Steer'],['E','Doors'],['Space','Emergency brake'],['1','Signal left'],['2','Signal right'],['G','Steering assist'],['X','Pedal coach'],['T','Parking brake'],['C','Change view'],['F','Remind a rider'],['B','Hand over or drive'],['Q','Step off at a stop'],['R','Walk back to bus'],['Z','Street guide'],['Slash','Pocket camera'],['Y','Walk to the back'],['J','Read a note'],['P','Pause and timetable','menu']],
    },
    story: {
      label: 'Pip’s first night',
      steps: [
        [
          'Follow the scarf',
          `Take the front step and look down the aisle. A green scarf is tucked into a seat. Choose Walk to explore, or let the opening play out.`,
        ],
        [
          'Meet the neighbours',
          `Pick a name in the journal to walk there. Help two neighbours in each district. Your first gift is never far from the clock.`,
        ],
        [
          'Drive to the next stop',
          `Punch your ticket on the bridge. Drive past the three amber lamps on the right. Stop in the marked bay and open the doors, or use ${k('G', 'Ride along')} to let Nell drive. Any driving input takes the wheel back.`,
        ],
        [
          'Lost property',
          `With Nell driving, use ${k('B', 'Chase luggage')} to go inside. Catch all three suitcases before your stop. Use ${k('E', 'Follow tracks', 'walk')} to find one that gets away.`,
        ],
        [
          'Read the small print',
          `Row five has a timetable. Turn it over for a note that changes through the night. At the lending desk, a card and a trail of paw prints lead to a very patient reader.`,
        ],
        [
          'Deliver the air mail',
          `Help Dave photograph three whales. Open the journal to fly with Marigold. Collect the envelopes below the balloons. Use ${k('G', 'Glide', 'flight')} for a hand with steering.`,
        ],
        [
          'Send a postcard',
          `Dave lends you a camera. Take it out with ${k('V', 'the camera button', 'walk')}. Find Nina in Clock Market for four small commissions. Keep your favourite pictures in the album.`,
        ],
      ],
      keys: [
        ['WASD', 'Walk', 'walk'],
        ['Drag', 'Look around', 'walk'],
        ['Space', 'Wingbeat · hold to glide', 'walk'],
        ['E', 'Talk or pick up', 'walk'],
        ['H', 'Greet a neighbour', 'walk'],
        ['J', 'Journal', 'walk'],
        ['C', 'Face the station', 'walk'],
        ['V', 'Camera', 'walk'],
        ['R', 'Return to landing', 'walk'],
        ['G', 'Hand over to Nell'],
        ['B', 'Chase luggage'],
        ['Space', 'Boost in flight', 'flight'],
        ['P', 'Take a break', 'menu'],
      ],
    },
    night: {
      label: 'One lap before dawn',
      steps: [
        [
          'Wait for the queue',
          `You start at Central Station with the doors open. Use ${k('E', 'Doors')} once while passengers board to queue departure. Use it again to cancel.`,
        ],
        [
          'Mind the red lights',
          `Hold ${k('W', 'Drive')} to move. Use ${k('S', 'Brake')} to slow down. Release, then press again at a standstill to reverse. Keep to 50 km/h past the yellow cameras.`,
        ],
        [
          'Pull into the bay',
          `Ease to the right. Stop in the marked bay and use ${k('E', 'Doors')}. Aim for the middle to build a perfect stop streak. Steering assist follows the lane until you steer.`,
        ],
        [
          'Decide who rides',
          `Hear out each new arrival. You can decline a request. Choose a ticket during the ride to read it again, check the drop-off and see how the passenger feels.`,
        ],
        [
          'Finish at Central',
          `Keep each special passenger’s mood at 80% or above for a stamp. Close the doors at the terminus to save your takings and your ticket book.`,
        ],
      ],
      keys: [
        ['W', 'Accelerate'],
        ['S', 'Brake · reverse'],
        ['AD', 'Steer'],
        ['Space', 'Brake only'],
        ['E', 'Doors'],
        ['H', 'Horn'],
        ['L', 'Cabin lights'],
        ['1', 'Accept', 'menu'],
        ['2', 'Decline', 'menu'],
        ['C', 'Cycle views'],
        ['G', 'Steering assist'],
        ['R', 'Back to the road'],
        ['N', 'Radio'],
        ['P', 'Pause and map', 'menu'],
      ],
    },
    road: {
      label: 'The bus is yours',
      steps: [
        [
          'An evening off',
          `Explore without a timetable, passengers or fines. Follow the loop or turn back. Watch how the rear wheels cut inside a bend.`,
        ],
        [
          'Step inside',
          `Stop in town and use ${k('B', 'Walk inside')}. The bus stays where you parked it. You can come back to the cab or set off on a story drive.`,
        ],
        [
          'Test the suspension',
          `Try the crates and barriers beyond Central. Cycle views with ${k('C', 'the camera button')} for a close look at the front wheel. Use ${k('T', '¼×')} for slow motion.`,
        ],
        [
          'The Picture Run',
          `Tap ${k('V', 'the camera with a number')} near each stop. Pick the light and a view. Your first print goes into the album. Save a poster at any time. All eleven prints earn a coat of harbour green.`,
        ],
        [
          'A closed bridge',
          `Use ${k('X', 'Crash test')} to try a run against two parked cars. Watch the tyre marks and damage, then use ${k('E', 'Restart')} for a fresh run or ${k('R', 'Repair bus')} to repair. Switch back to the city at any time.`,
        ],
      ],
      keys: [
        ['W', 'Accelerate'],
        ['S', 'Brake · reverse'],
        ['AD', 'Steer'],
        ['Space', 'Brake only'],
        ['B', 'Walk inside when parked'],
        ['V', 'The Picture Run'],
        ['C', 'Cycle cameras'],
        ['Drag', 'Look around'],
        ['G', 'Steering assist'],
        ['R', 'Repair bus'],
        ['T', 'Slow motion'],
        ['X', 'Change course'],
        ['E', 'Restart on the bridge'],
        ['P', 'Pause and map', 'menu'],
      ],
    },
  };
  const spec = sets[mode];
  return `<div class="help-steps"><h3>${spec.label}</h3>
    <ol>${spec.steps.map(([name, body]) => `<li><b>${name}</b>${body}</li>`).join('')}</ol>
   </div><aside class="quick-keys">
     <h3>${touch ? 'On a touchscreen' : 'At the controls'}</h3>
     ${
       touch
         ? `<p>Tap to choose a destination. Drag across the scene to look around. When you drive, hold a pedal and steer with your other hand.</p>`
         : `<dl>${spec.keys.map(([key, name, c = 'road']) => `<div><dt>${bindings.cap(key, c)}</dt><dd>${name}</dd></div>`).join('')}</dl>`
     }
     <button type="button" data-controls>${icon('gamepad')} Controls ${icon('right')}</button>
   </aside>`;
}
export function handbook(mode: Mode, touch: boolean) {
  return `<div class="guide-choices" role="group" aria-label="Which part of the game?">
     ${modes.map((id) => `<button type="button" aria-pressed="${mode === id}" data-topic="${id}">${postcard(id)}<span>${titles[id]}</span></button>`).join('')}
    </div><div class="help-page">${topic(mode, touch)}</div>`;
}
export function wireHandbook(page: HTMLElement, touch: boolean, controls: (btn: HTMLElement) => void) {
  const current = page.querySelector<HTMLElement>('.help-page')!;
  const connect = () => {
    const btn = current.querySelector<HTMLButtonElement>('[data-controls]')!;
    btn.onclick = () => controls(btn);
  };
  connect();
  const items = page.querySelectorAll<HTMLButtonElement>('[data-topic]');
  for (const b of items)
    b.onclick = () => {
      const key = b.dataset.topic as Mode;
      for (const tab of items) tab.setAttribute('aria-pressed', String(tab === b));
      current.innerHTML = topic(key, touch);
      connect();
    };
}
