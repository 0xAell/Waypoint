// Each entry has its own Vite module graph and/or muted page. Running one
// at a time keeps large worlds out of each other's renderer and GPU budget.
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const groups = {
  walk: `
    waypoint-boarding-work waypoint-opening waypoint-glance waypoint-cushions waypoint-folding waypoint-blind waypoint-cord waypoint-march waypoint-reach-wheel waypoint-tailcoat waypoint-hello waypoint-pocket waypoint-passage waypoint-stride waypoint-look waypoint-touch album-return album-handoff album-saloon-ride album-neighbor waypoint-wallbox waypoint-window waypoint-softkeys waypoint-changer waypoint-pickup waypoint-levers waypoint-wheel waypoint-pickwheel waypoint-ink waypoint-lean waypoint-strips waypoint-keybed waypoint-keycaps waypoint-sightline waypoint-interval waypoint-join waypoint-runner waypoint-horizon waypoint-railway waypoint-dials waypoint-distance waypoint-stop
    waypoint-steps waypoint-neighbours waypoint-greeting waypoint-elbow waypoint-passing waypoint-shoes waypoint-powder waypoint-snowlight waypoint-lodge waypoint-promenade waypoint-welcome waypoint-guestbook waypoint-porch waypoint-yard waypoint-waystation waypoint-correspondence waypoint-lettering waypoint-fired waypoint-threshold waypoint-retrace waypoint-hail waypoint-screening waypoint-homeward waypoint-folds waypoint-stanchion waypoint-footboard waypoint-step-light waypoint-terrace waypoint-view waypoint-glass waypoint-pull-in waypoint-curbside waypoint-desk waypoint-berth waypoint-reminder waypoint-melt waypoint-midwinter waypoint-visor waypoint-shimmer waypoint-desk-reach waypoint-pedals waypoint-guidance waypoint-coasting waypoint-rockers waypoint-signals waypoint-legend waypoint-fittings waypoint-bench waypoint-regulars waypoint-library waypoint-counter waypoint-service-counters waypoint-grip waypoint-ride
  `.trim().split(/\s+/),
  waypoint: `
    waypoint-arcade waypoint-network waypoint-media waypoint-programme waypoint-courier waypoint-sightlines waypoint-faces waypoint-archive waypoint-requests waypoint-passport rider-copy waypoint-letters waypoint-cabin-map
    waypoint-cabin album-worlds album-world-wolf album-world-visibility
    album-world-pilgrim album-world-motion album-world-mantle album-world-kittens
    album-world-hare album-world-hands album-world-flyover album-world-cues
    album-world-clearance album-world-canter album-wind album-wharf
    album-welcome album-watchpost album-verge waypoint-windowlight waypoint-lawn waypoint-glide waypoint-sparks waypoint-skywatch album-trim
    album-traveler-sleeves album-traveler-seat album-traveler-reach album-traveler-fitting
    album-transfer album-street-lens album-sleeve album-sight
    album-shoals album-sequence album-save-tail album-roaster
    album-river album-requests album-reading album-player
    album-pilot album-physical album-pavement album-pairs
    album-newspaper album-mixtape album-mixer album-mesh
    album-listeners-physical album-listeners album-landmarks album-glances
    album-egrets album-drift album-directory album-dies
    album-cuts album-company album-coffee album-coast
    album-clock album-clearing album-city-queue
  `.trim().split(/\s+/),
  simulation: `
    adhesion air-exchange amber axles boat borough
    borough-access borough-aim borough-art borough-attention borough-browse borough-canopies
    borough-chess borough-clocks borough-coach borough-collateral borough-contacts borough-customers
    borough-damage borough-doors borough-drive borough-entry borough-errands borough-exhibits
    borough-finish borough-forecourts borough-fragments borough-fronts borough-furnishings borough-gardens
    borough-glass borough-ground borough-hands borough-horizon borough-hosts borough-lanterns
    borough-light borough-lounge borough-objects borough-orders borough-platforms borough-promenade
    borough-readings borough-replies borough-return borough-roam borough-rotunda borough-sash
    borough-seats borough-sight borough-spray borough-stalls borough-steps borough-stock
    borough-stone borough-sun borough-survey borough-thresholds borough-tracks borough-tumble
    borough-venues borough-winter city-bounds club-roll column company-access
    company-acting company-cane company-cast company-clock company-crowd company-cues
    company-cup company-curb company-dispatch company-events company-eyes company-face
    company-fares company-footwell company-groom company-guests company-hands company-landscape company-lids company-limbs
    company-models company-moments company-motion company-neighbors company-pace company-page
    company-platform company-props company-scarves company-sight company-script company-sketch company-space company-step
    company-stop company-talk company-voice control-pose crosstown cylinders demand
    directory east-drive elsewhere forecast guide-steps hand-contact headways
    interline itinerary joints leaf-wake lining narrows
    operators palm park patterns ped-signals plumes
    rack readers recorder roadgear rookery seating
    sheetmetal shunting shuttle side-watch sieving steering-rig
    taxi-door taxi-rank tour traction transfers week
    wheel-hands yard-card
 `
    .trim()
    .split(/\s+/),
  streets: `
    audio-clock avenue-light bay-run block boathouse boom
    bootprints borough-camera borough-collapse borough-crowd borough-entry-camera borough-facade
    borough-highlights borough-impacts borough-landmarks borough-objects-camera borough-outing borough-pad
    borough-panes borough-parallax borough-platform-camera borough-reflection borough-refresh borough-shade
    borough-stream borough-world brass bridge-gap cab-sightlines camera-batches carriage-service
    changing-light circuit-pad column-view company company-board composite cones
    console-pad convoy crew demist docket door-edge
    drivers elsewhere-canopy elsewhere-crossing elsewhere-gates elsewhere-ground elsewhere-light
    elsewhere-orison elsewhere-pelagos elsewhere-rail elsewhere-ride elsewhere-shops elsewhere-shore
    elsewhere-soundings elsewhere-startup extra-board eyeline fare-hold feather
    fellow-travellers first-snow fit-clearance flanks flood grand-tour
    guide-map hail hand-steer handover incidents interchange
    last-chance lenses lesson logbook loose-work mains
    motorpool museum nursery operation operator-cab outdoor
    passing-lamps pavement-life payload plane-trees repeater reach request-live reverse
    rig-cab right-of-way rim road-pad roofs roster
    roster-run run-box salt-run schedule-card seat-and-mirrors shuttle-street
    signal-heads soundings stepwells street-recovery switch-clearance taxi-fare
    taxi-lane through timepiece trackside trip-camera two-hands
    validator voices voyage walk window-seat winter-duties
    working-timetable yard
 `
    .trim()
    .split(/\s+/),
};
const [group, ...args] = process.argv.slice(2);
const from = args.find((arg) => arg.startsWith('--from='))?.slice(7);
if (!Object.hasOwn(groups, group) || args.some((v) => v !== '--list' && v !== '--from=' + from)) {
  console.error('Usage: node scripts/check-shift.mjs simulation|streets|waypoint|walk [--list] [--from=test-name]');
  process.exit(2);
}
const names = groups[group];
if (new Set(names).size !== names.length) throw Error('Duplicate test in ' + group);
if (from !== undefined && !names.includes(from)) throw Error('Unknown test: ' + from);
const start = from ? names.indexOf(from) : 0;
if (args.includes('--list')) {
  console.log(names.slice(start).join('\n'));
  process.exit(0);
}
const failed = [];
const root = fileURLToPath(new URL('../', import.meta.url));
for (let i = start; i < names.length; i++) {
  const name = names[i];
  const t = performance.now();
  const task = spawnSync(process.execPath, ['tests/' + name + '.mjs'], { cwd: root, stdio: 'inherit' });
  if (task.error) throw task.error;
  if (task.signal === 'SIGINT' || task.signal === 'SIGTERM') process.exit(130);
  if (task.status !== 0) failed.push(name);
  console.log(
    `[${i + 1}/${names.length}] ${name} · ${task.status === 0 ? 'pass' : 'FAIL'} · ${((performance.now() - t) / 1000).toFixed(1)}s`,
  );
}
console.log(`${group} · ${names.length - start - failed.length}/${names.length - start} passed`);
if (failed.length) {
  console.error('Failed:', failed.join(', '));
  process.exitCode = 1;
}
