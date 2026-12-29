import { Rng } from '../core/math';

// Deliberately fictional defect scenarios. The inspection runs off the
// passenger clock and cannot be entered with a live load or in traffic.
export const stations = [
  {
    id: 'front',
    title: 'Left indicator',
    pose: [-1.72, 1.22, -7.88, -0.69, 1.16, -5.66],
    go: 'Signal left',
    look: 'Watch the amber lamp below the driver. Look for two pulses.',
  },
  {
    id: 'tyre',
    title: 'Steer tyre',
    pose: [-2.59, 0.84, -3.39, -1.15, 0.62, -3.04],
    go: 'Fit gauge',
    look: 'Check the pointer against the green band on this coach’s gauge.',
  },
  {
    id: 'tail',
    title: 'Right indicator',
    pose: [1.82, 1.48, 8.02, 0.78, 1.36, 5.61],
    go: 'Signal right',
    look: 'Check for two flashes at the curbside rear corner.',
  },
  {
    id: 'centre',
    title: 'Rear exit',
    pose: [2.39, 1.37, 0.07, 1.23, 1.31, -0.01],
    go: 'Test rear',
    look: 'Both panels should lift clear, open fully and return to the seal.',
  },
  {
    id: 'entry',
    title: 'Front entrance',
    pose: [2.44, 1.38, -4.89, 1.21, 1.27, -4.54],
    go: 'Test front',
    look: 'Watch both leaves fold away and check the interlock holds until shut.',
  },
  {
    id: 'blades',
    title: 'Windscreen',
    pose: [0.06, 1.74, -8.23, 0, 1.78, -5.53],
    go: 'Test wipers',
    look: 'Compare both wipers. Each should sweep the glass and park.',
  },
  {
    id: 'tanks',
    title: 'Service air',
    pose: [-0.69, 1.67, -4.496, -0.716, 1.279, -5.17],
    go: 'Apply brake',
    look: 'Watch the two needles. They should settle after an initial pressure drop.',
  },
  {
    id: 'park',
    title: 'Parking brake',
    pose: [-0.725, 1.72, -4.193, -0.706, 1.39, -5.31],
    go: 'Test hold',
    look: 'Listen for the engine under load. Check the bus holds the mark.',
  },
] as const;
export type Point = (typeof stations)[number]['id'];
const issues = ['front', 'tyre', 'centre', 'blades', 'tanks', 'clear', 'clear', 'clear'] as const;
export type Fault = (typeof issues)[number];
export interface YardSlip {
  fault: Fault;
  seconds: number;
  queries: number;
}
const work: Record<Fault, string> = {
  front: 'Replaced the left flasher fuse',
  tyre: 'Fitted a spare front wheel',
  centre: 'Aligned the rear guide rail',
  blades: 'Refitted the wiper linkage',
  tanks: 'Sealed the service line',
  clear: 'All clear',
};
export const repairNote = (fault: Fault) => work[fault];
export const yardFault = (seed: number) =>
  issues[Math.floor(new Rng((Math.imul(seed, 0x557ad99d) ^ 0xd3425531) >>> 0).next() * issues.length)];
export const validateSlip = (s: YardSlip) =>
  !!s &&
  issues.includes(s.fault) &&
  Number.isSafeInteger(s.seconds) &&
  s.seconds > 0 &&
  s.seconds <= 1e7 &&
  Number.isSafeInteger(s.queries) &&
  s.queries >= 0 &&
  s.queries <= 10000;
export const receipt = (s: YardSlip) =>
  'Eight checks · ' + work[s.fault] + (s.fault === 'clear' ? '' : ' and retested') + ' · ' + s.seconds + 's';

export const reading = () => ({
  blink: 0,
  psi: 0,
  front: 0,
  rear: 0,
  sealed: true,
  sweep: 0,
  rest: 0,
  drop: 0,
  held: true,
  rpm: 0,
});
export type Gauge = ReturnType<typeof reading>;
export function readCheck(id: Point, m: Gauge) {
  switch (id) {
    case 'tail':
    case 'front':
      return { ok: m.blink >= 2, line: m.blink ? m.blink + ' amber flashes' : 'Lamp stayed dark' };
    case 'tyre':
      return {
        ok: m.psi >= 104 && m.psi <= 118,
        line: m.psi + ' psi · ' + (m.psi < 104 ? 'below green' : m.psi > 118 ? 'above green' : 'in green'),
      };
    case 'centre':
    case 'entry': {
      const travel = id === 'entry' ? m.front : m.rear;
      return {
        ok: travel === 1 && m.sealed && m.held,
        line:
          Math.round(travel * 100) + '% travel · ' + (!m.held ? 'brake released' : m.sealed ? 'sealed' : 'seal open'),
      };
    }
    case 'blades':
      return {
        ok: m.sweep > 1.22 && m.rest < 0.16,
        line:
          m.sweep < 1.22
            ? 'Curbside blade stationary'
            : m.rest > 0.16
              ? 'Blade failed to park'
              : 'Paired sweep · parked',
      };
    case 'tanks':
      return {
        ok: m.drop > 3.5 && m.drop < 5.1,
        line: m.drop.toFixed(1) + ' psi drop · ' + (m.drop > 5.1 ? 'line losing air' : 'pressure steady'),
      };
    case 'park':
      return {
        ok: m.held && m.rpm > 810,
        line: Math.round(m.rpm) + ' rpm · ' + (m.held ? 'held the mark' : 'movement'),
      };
  }
}
