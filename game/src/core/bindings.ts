/** Key codes in the simulation describe actions. A physical key can change
 * without changing the input used for replays, touch controls or tests.
 * Never restore control preferences from somebody else's story file. */
export const groups = [
  [
    'Travel',
    [
      ['W', 'Forward', 'Walk, accelerate or climb'],
      ['S', 'Back', 'Brake, reverse or dive'],
      ['A', 'Left', 'Walk or steer'],
      ['D', 'Right', 'Walk or steer'],
      ['Space', 'Wingbeat', 'Hold to glide, boost in flight or brake on the road'],
      ['E', 'Interact', 'Speak, open doors or take a photograph'],
      ['C', 'View', 'Centre on foot or cycle road and flight views'],
      ['R', 'Recover', 'Return to a landing, repair the bus or reset a puzzle'],
    ],
  ],
  [
    'In town',
    [
      ['J', 'Journal', 'Read found papers, open the map or turn camera pages'],
      ['H', 'Call', 'Greet, ask for a hint or sound the horn'],
      ['V', 'Camera', 'Free drive picture run, Pip’s lens or hide city instruments'],
      ['Slash', 'Pocket camera', 'Photograph your Manhattan journey'],
      ['Q', 'Stop / pose', 'Request the next stop or change Pip’s pose'],
      ['F', 'Freeze', 'Remind a rider, hold the scene or turn a keepsake over'],
      ['Z', 'Inspect', 'Open the Manhattan guide, look closer or undo a ticket swap'],
      ['Minus', 'Zoom out', 'Pull the lens back or look at the left switches'],
      ['Equal', 'Zoom in', 'Move the lens closer or look at the transmission'],
    ],
  ],
  [
    'In the cab',
    [
      ['Semicolon', 'Front door', 'Release or close the front entrance in Manhattan'],
      ['Quote', 'Rear door', 'Release or close the rear exit in Manhattan'],
      ['G', 'Assist', 'Steering, guided trips or the camera grid'],
      ['Comma', 'Wipers', 'Cycle the windscreen wipers on city routes'],
      ['Period', 'Demist', 'Switch between demisting and auto ventilation'],
      ['B', 'Inside', 'Hand over, take the wheel or chase luggage'],
      ['Y', 'Rear aisle', 'Walk to the back of the bus while March drives'],
      ['L', 'Lights', 'Cabin lamps or camera exposure'],
      ['X', 'Course', 'Pedal coach in Manhattan or switch Free drive courses'],
      ['T', 'Slow motion', 'Parking brake in Manhattan, Free drive or change film stock'],
      ['N', 'Cab radio', 'Toggle the radio on a city shift. Choose songs at the rear jukebox.'],
      ['M', 'Sound', 'Mute or unmute'],
      ['P', 'Pause', 'Take a break or resume'],
    ],
  ],
  [
    'Look around',
    [
      ['U', 'Look left', 'On foot or in the cab'],
      ['O', 'Look right', 'On foot or in the cab'],
      ['I', 'Look up', 'On foot or in the cab'],
      ['K', 'Look down', 'On foot or in the cab'],
    ],
  ],
] as const;

const assignable = groups.flatMap(([, items]) => items.map(([k]) => k));
const physical = (name: string) => (/^[A-Z]$/.test(name) ? 'Key' + name : name);
const codes: string[] = assignable.map((k) => physical(k));
const available = [
  ...Array.from('ABCDEFGHIJKLMNOPQRSTUVWXYZ', physical),
  ...[
    'Space',
    'Minus',
    'Equal',
    'BracketLeft',
    'BracketRight',
    'Quote',
    'Semicolon',
    'Comma',
    'Period',
    'Slash',
    'Backslash',
    'Backquote',
  ],
];
const marks: Record<string, string> = {
  Minus: '−',
  Equal: '=',
  BracketLeft: '[',
  BracketRight: ']',
  Quote: '’',
  Semicolon: ';',
  Comma: ',',
  Period: '.',
  Slash: '/',
  Backslash: '\\',
  Backquote: '\u0060',
};
export function display(code: string) {
  return marks[code] || code.replace(/^Key([A-Z])$/, '$1');
}

/** Slots 0–5, 10 and 11 are the eight assignable play buttons.
 * Menu navigation stays fixed so it is always possible to undo a swap. */
export const padSlots = [0, 1, 2, 3, 4, 5, 10, 11];
export const face = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'View', 'Menu', 'LS', 'RS', '↑', '↓', '←', '→'];
export const position = [
  'Bottom',
  'Right',
  'Left',
  'Top',
  'Left shoulder',
  'Right shoulder',
  'Left trigger',
  'Right trigger',
  'View',
  'Menu',
  'Left stick press',
  'Right stick press',
];
export const games = [
  [
    'On foot',
    [
      [0, 'Talk or use'],
      [1, 'Cancel or step out'],
      [2, 'Fly or glide'],
      [3, 'Journal'],
      [4, 'Dave’s lens'],
      [5, 'Greet'],
      [10, 'Return to landing'],
      [11, 'Centre view'],
    ],
  ],
  [
    'Driving',
    [
      [0, 'Doors'],
      [1, 'Walk inside or chase luggage'],
      [2, 'Brake only'],
      [3, 'Change view'],
      [4, 'Cabin lights'],
      [5, 'Horn'],
      [10, 'Ride controls or cab radio'],
      [11, 'Centre view'],
    ],
  ],
  [
    'In flight',
    [
      [0, 'Boost'],
      [1, 'Choose a route'],
      [2, 'Glide'],
      [3, 'Change view'],
      [4, 'Call'],
      [5, 'Boost'],
      [10, 'Restart flight'],
    ],
  ],
  [
    'Taking photos',
    [
      [0, 'Shutter'],
      [1, 'Put away'],
      [2, 'Selfie'],
      [3, 'Album'],
      [4, 'Pose'],
      [5, 'Hold still'],
      [10, 'Grid'],
      [11, 'Reset shot'],
    ],
  ],
] as const;
export type Context = 'walk' | 'road' | 'flight' | 'lens' | 'menu' | 'puzzle';
const actions: Record<Context, Record<string, number | string>> = {
  menu: { '1': 0, '2': 1, Space: 0, Enter: 0, Tab: 5 },
  road: {
    W: 7,
    S: 6,
    A: 'L',
    D: 'L',
    AD: 'L',
    Space: 2,
    E: 0,
    B: 1,
    C: 3,
    L: 4,
    H: 5,
    N: 10,
    G: 12,
    R: 13,
    T: 14,
    X: 15,
  },
  walk: { E: 0, B: 1, Space: 2, J: 3, V: 4, H: 5, R: 10, C: 11 },
  lens: { E: 0, Space: 0, C: 1, V: 2, J: 3, Q: 4, F: 5, G: 10, R: 11, Minus: 6, Equal: 7, L: 'D-pad', T: 'D-pad' },
  flight: { Space: 0, J: 1, G: 2, C: 3, H: 4, R: 10 },
  puzzle: { E: 0, Space: 0, H: 2, R: 3, F: 2, Z: 3 },
};

export const tuningDefaults = { sensitivity: 100, deadzone: 18, invert: false, southpaw: false };
type Tuning = typeof tuningDefaults;
export type Adjustment = keyof Tuning;
const storage = 'waypoint-controls-v1';
type Assignment = Record<string, string>;
function normalKeys(input: unknown) {
  const bound: Assignment = {};
  // A newly allocated command may occupy a key the driver previously
  // repurposed. Honor the old assignment, then use the vacated slot.
  const later = ['KeyY','Semicolon','Quote','Slash'].filter(code => !input || typeof input !== 'object' || !Object.hasOwn(input,code))
  for (const code of codes) {
    if(later.includes(code))continue
    const dest = input && typeof input === 'object' && Object.hasOwn(input, code) ? (input as Assignment)[code] : code;
    if (!available.includes(dest) || Object.values(bound).includes(dest)) return {};
    bound[code] = dest;
  }
  for(const code of later){
    const used=Object.values(bound)
    const free=[code,...codes,...available].find(key=>!used.includes(key))
    if(!free)return {}
    bound[code]=free
  }
  return bound;
}
function normalButtons(value: unknown): number[] {
  return Array.isArray(value) && value.length === padSlots.length && padSlots.every((slot) => value.includes(slot))
    ? [...value]
    : [...padSlots];
}

export class Bindings {
  private keys: Assignment = {};
  private buttons = [...padSlots];
  private map = new Map<string, string>();
  pad = false;
  tuning: Tuning = { ...tuningDefaults };
  saved = true;

  constructor() {
    try {
      const data = JSON.parse(localStorage.getItem(storage) || 'null');
      if (data?.version === 1) {
        this.keys = normalKeys(data.keys);
        this.buttons = normalButtons(data.buttons);
        const { sensitivity, deadzone, invert, southpaw } = data;
        if (Number.isInteger(sensitivity) && sensitivity >= 40 && sensitivity <= 200)
          this.tuning.sensitivity = sensitivity;
        if (Number.isInteger(deadzone) && deadzone >= 6 && deadzone <= 38) this.tuning.deadzone = deadzone;
        this.tuning.invert = invert === true;
        this.tuning.southpaw = southpaw === true;
      }
    } catch {
      this.saved = false;
    }
    this.rebuild();
  }
  private rebuild() {
    this.map.clear();
    for (const k of codes) this.map.set(this.keys[k] ?? k, k);
  }
  private changed() {
    this.rebuild();
    try {
      localStorage.setItem(
        storage,
        JSON.stringify({ version: 1, keys: this.keys, buttons: this.buttons, ...this.tuning }),
      );
      this.saved = true;
    } catch {
      this.saved = false;
    }
    this.refresh();
  }
  key(code: string) {
    return this.map.get(code) ?? (codes.includes(code) ? '' : code);
  }
  name(name: string) {
    return display(this.keys[physical(name)] ?? physical(name));
  }
  button(slot: number) {
    return this.buttons[padSlots.indexOf(slot)] ?? slot;
  }
  /** Swap instead of stranding an action without a control. */
  assign(name: string, key: string) {
    const slot = physical(name);
    if (!codes.includes(slot) || !available.includes(key)) return null;
    const other = this.map.get(key);
    const previous = this.keys[slot] ?? slot;
    if (other) this.keys[other] = previous;
    this.keys[slot] = key;
    this.changed();
    return other && other !== slot ? display(other) : '';
  }
  assignButton(slot: number, pressed: number) {
    if (!padSlots.includes(slot) || !padSlots.includes(pressed)) return false;
    const at = padSlots.indexOf(slot),
      other = this.buttons.indexOf(pressed);
    this.buttons[other] = this.buttons[at];
    this.buttons[at] = pressed;
    this.changed();
    return true;
  }
  adjust(key: Adjustment, amount = 1) {
    if (key === 'invert' || key === 'southpaw') this.tuning[key] = !this.tuning[key];
    else {
      const min = key === 'sensitivity' ? 40 : 6,
        max = key === 'sensitivity' ? 200 : 38;
      this.tuning[key] = Math.max(min, Math.min(max, this.tuning[key] + amount * (key === 'sensitivity' ? 10 : 2)));
    }
    this.changed();
  }
  reset(panel: 'keyboard' | 'gamepad' | 'feel') {
    if (panel === 'keyboard') this.keys = {};
    else if (panel === 'gamepad') this.buttons = [...padSlots];
    else this.tuning = { ...tuningDefaults };
    this.changed();
  }
  usingPad(pad: boolean) {
    if (this.pad === pad) return;
    this.pad = pad;
    this.refresh();
  }
  legend(name: string, zone: Context, pad = this.pad) {
    if (name === 'Move') return pad ? (this.tuning.southpaw ? 'R stick' : 'L stick') : 'Drag';
    if (pad) {
      if (name === 'P') return 'Menu';
      if (name === 'Esc') return 'B';
      if (name === 'WASD' || name === 'AD' || name === 'WAS') return this.tuning.southpaw ? 'R stick' : 'L stick';
      if (name === 'Drag') return this.tuning.southpaw ? 'L stick' : 'R stick';
      if (zone==='road' && name==='V') return face[this.button(11)]+'+'+face[this.button(3)];
      const k = actions[zone][name];
      if (typeof k === 'number') return face[zone === 'menu' || zone === 'puzzle' ? k : this.button(k)];
      if (k) return k;
    }
    if (name === 'WASD' || name === 'AD') return Array.from(name, (k) => this.name(k)).join('');
    return this.name(name);
  }
  cap(key: string, zone: Context) {
    return `<kbd data-hint="${key}" data-deck="${zone}">${this.legend(key, zone)}</kbd>`;
  }
  text(key: string, zone: Context) {
    return `<span data-hint="${key}" data-deck="${zone}">${this.legend(key, zone)}</span>`;
  }
  keysIn(html: string, zone: Context) {
    return html.replace(/<kbd>([A-Za-z0-9 ]+)<\/kbd>/g, (_, k) => this.cap(k, zone));
  }
  refresh() {
    if (typeof document === 'undefined') return;
    document.documentElement.classList.toggle('gamepad', this.pad);
    document.querySelectorAll<HTMLElement>('[data-hint][data-deck]').forEach((el) => {
      el.textContent = this.legend(el.dataset.hint!, el.dataset.deck as Context);
    });
    document.querySelectorAll<HTMLElement>('[data-key-title]').forEach((el) => {
      this.title(el, el.dataset.keyTitle!, el.dataset.deck as Context);
    });
  }
  title(el: HTMLElement, key: string, zone: Context, description?: string) {
    el.dataset.keyTitle = key;
    el.dataset.deck = zone;
    const label =
      description ?? el.dataset.legendCopy ?? (el.getAttribute('aria-label') || el.title).replace(/ \([^)]+\)$/, '');
    el.dataset.legendCopy = label;
    el.title = label + ' (' + this.legend(key, zone) + ')';
    if (el.hasAttribute('aria-label')) el.setAttribute('aria-label', el.title);
  }
}
export const bindings = new Bindings();
