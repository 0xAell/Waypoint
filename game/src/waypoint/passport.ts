import { runningOrder, sideFor, sides } from '../album/sequence';
import { journeys } from '../voyage/events';
import { progress, type PassportSources } from './passport-progress';

export type { PassportSources } from './passport-progress';

type Destination = '#aisle' | `#songs/${number}` | '#13M/local' | '#13M/local/limited' |
  '#13P/local' | '#13P/tide' | '#13L/local' | '#13L/tour';

/** Plain authored text. A reward is a margin note to reveal when earned.
 * All links work before and after earning the stamp. */
export interface Milestone {
  readonly id: string;
  readonly title: string;
  readonly objective: string;
  readonly reward: string;
  readonly current: number;
  readonly target: number;
  readonly earned: boolean;
  readonly cta: string;
  readonly href: Destination;
}

export interface Passport {
  readonly milestones: ReadonlyArray<Milestone>;
  readonly completed: number;
  /** References the suggested stamp. Once full, offers the ride home again. */
  readonly next: Milestone;
  /** False if a source is unavailable, damaged or marked session-only.
   * This reader never makes a test write or promises future persistence. */
  readonly saved: boolean;
}

type Link = Pick<Milestone, 'href' | 'cta'>;
const aisle = (cta: string): Link => ({ cta, href: '#aisle' });
const scenic = (number: number, cta: string): Link => ({ cta, href: `#songs/${number}` });
const grand: Link = { cta: 'Take the Grand tour', href: '#13L/tour' };
const issued = (id: string, title: string, objective: string, reward: string,
  count: number, target: number, link: Link): Milestone => Object.freeze({
  id, title, objective, reward, current: Math.min(count, target), target, earned: count >= target, ...link,
});

/**
 * Rebuild on opening the field passport or returning from a trip. No parallel
 * save or unlock flags. Streets reflect the latest 30 completed duties, Pip's
 * entries follow the active story, and world visits include scenic rides.
 * The host sends #aisle to the Long Aisle and the other hashes to city.link.
 */
export function readPassport(sources: PassportSources = {}): Passport {
  const { city, pass, visited, camera, saved } = progress(sources);
  const hasSide = (s: (typeof sides)[number]) => s.tracks.some((n) => visited.has(n));
  const letters = sides[sideFor(63)];
  const missingSide = sides.find((s) => !hasSide(s)) ?? sides[0];
  const nextWorld = runningOrder.find((n) => !visited.has(n)) ?? runningOrder[0];
  const wet = city.ports.has('tide');
  const found = city.note || pass.served.has(8);
  const choice = pass.ends.size > 0;
  const dave = pass.served.has(5);

  const fare = issued(
    'first-fare', 'Room for one more',
    'Pick up at least one passenger and finish a Manhattan duty.',
    'Evelyn keeps a spare transfer under the clip. “For the one you see running.”',
    Number(city.fare), 1, { cta: 'Take the 13M', href: '#13M/local' },
  );
  const marsh = issued(
    'marsh', 'A lamp among the reeds',
    'Ride into Lantern Marsh in Songs Between Stops. Stay until the world comes into view.',
    'On Evelyn’s map a pencil line runs into the reeds. Beside it she’s written, “Stop if the porch light’s on.”',
    Number(visited.has(119)), 1, scenic(119, 'Visit Lantern Marsh'),
  );
  const market = issued(
    'market', 'The seats by the heater',
    'Help two neighbours in Clock Market inside the Long Aisle.',
    'Pip saves two places by the heater. Soon there’s a pair of wet mittens drying on the rail.',
    [0, 1, 2].filter((i) => pass.served.has(i)).length, 2, aisle('Find Clock Market'),
  );
  const stops = issued(
    'stops', 'Thirteen calls',
    'Serve 13 Manhattan stops in your last 30 duties. Misses and empty request stops don’t count.',
    'At each stop Evelyn draws a little door on the back of a ticket. The thirteenth one is open.',
    city.stops, 13, { cta: 'Drive the 13L', href: '#13L/local' },
  );
  const crossing = issued(
    'crossing', 'The ferry connection',
    'Finish a duty that reaches Pelagos (High water) and visit Friends’ Crossing in Songs Between Stops.',
    'Silas dries the two timetables on the dash. Both last departures say “Wait for the other one.”',
    Number(wet) + Number(visited.has(31)), 2,
    wet ? scenic(31, 'Visit Friends’ Crossing') : { cta: 'Ride High water', href: '#13P/tide' },
  );
  const print = issued(
    'photograph', 'A picture to keep',
    sources.photos ? 'Save a photo with the pocket camera or help Dave photograph the whales in Lantern Arcade.'
      : 'Help Dave photograph the whales in Lantern Arcade to earn his spare lens.',
    'Dave turns the print towards the light. “There, in the corner. See who’s waving?”',
    Number(camera || dave), 1,
    !sources.photos || pass.stage > 0 ? aisle(pass.stage ? 'Find Dave' : 'Reach Lantern Arcade')
      : { cta: 'Take the 13P', href: '#13P/local' },
  );
  const post = issued(
    'post', 'No street address',
    'Find a clue on a finished duty or earn the Horseman’s letter. Visit a world from “Letters never sent”.',
    'The envelope says “Last window, left side.” Silas knows the name without turning it over.',
    Number(found) + Number(hasSide(letters)), 2,
    found ? scenic(letters.tracks[0], 'Open “Letters never sent”')
      : aisle(pass.stage >= 2 ? 'Find the Horseman' : 'Reach Foundry Hill'),
  );
  const transfers = issued(
    'transfers', 'Three holes in the ticket',
    'Finish all three Long Aisle journeys. Help two neighbours in each district, then take the drive.',
    'Pip holds his ticket up to the station clock. Through each hole he can see a different minute.',
    pass.stage, 3, aisle('Travel with Pip'),
  );
  const tour = issued(
    'tour', 'Five ways back to Fifth',
    'Visit all five Grand tour worlds on completed duties. Separate trips to the same destinations count.',
    'A passenger taps the timetable. “Do we get the same driver on the moon?” March straightens his cap.',
    city.ports.size, journeys.length, grand,
  );
  const sidesSeen = issued(
    'sides', 'The long way round',
    'Visit one world on each of the twelve sides of Songs Between Stops.',
    'Silas folds the map a twelfth time. “Near enough now to see the porch.”',
    sides.filter(hasSide).length, sides.length,
    scenic(missingSide.tracks[0], 'Open “' + missingSide.name + '”'),
  );
  const home = issued(
    'home', 'Last one home',
    'Choose a future for Alderwick in the Long Aisle. Finish a Manhattan duty with passengers and no missed stops.',
    'Evelyn waits until a kitchen light comes on. Then she releases the brake. “That’s everyone, Mr March.”',
    Number(choice) + Number(city.clean), 2,
    !choice ? aisle('Return to Alderwick') : { cta: 'Take the 13M Limited', href: '#13M/local/limited' },
  );
  const map = issued(
    'map', 'The other side of the map',
    'Visit all ' + runningOrder.length + ' worlds in Songs Between Stops. Repeats count once.',
    'In the morning Pip leaves a drawing on the driver’s seat. Every street leads to the same warm kitchen.',
    visited.size, runningOrder.length, scenic(nextWorld, 'Visit world ' + String(nextWorld).padStart(3, '0')),
  );

  const milestones = Object.freeze([fare, marsh, market, stops, crossing, print, post, transfers, tour, sidesSeen, home, map]);
  // Finish the connection already in the passenger's hand. In particular an
  // invitation can come by chance, but the Horseman gives a reliable route.
  const transfer = [
    market.current === 1 && market,
    found && post,
    wet && crossing,
    pass.stage === 3 && !choice && home,
    visited.has(31) && crossing,
  ].find((m) => m && !m.earned);
  const next = transfer || milestones.find((m) => !m.earned) || home;
  return Object.freeze({ milestones, completed: milestones.filter((m) => m.earned).length, next, saved });
}
