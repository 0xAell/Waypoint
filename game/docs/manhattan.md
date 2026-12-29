# Manhattan Duty · implementation notes

The survey, route geometry and sources here carry forward from version 3. For the current driving model, assistance, passenger journeys, interiors and validation, see [Through Service](through-service.md) and the [operator’s handbook](operator.md).

[Open the run card](https://0xaell.github.io/Waypoint/#13M) · [Learn the cab](driver.md) · [Roadmap and acceptance tests](roadmap.md) · [Story architecture](alderwick.md)

A Manhattan driver has a different job from a clockwork courier delivering mail. Evelyn Price can complete a whole shift without opening a story menu. The traffic, passenger service and grade stand on their own. The invitation to look closer comes from a seat, a fare or an object aboard the coach.

[![A bird’s-eye view south on Fifth with the park on the right](media/manhattan-museum-mile.jpg)](media/manhattan-museum-mile.jpg)

## The survey

We chose the east edge of Central Park for three reasons. The park orients a player without a minimap. The two avenues give the return journey a different skyline. The streets around the museums are unusually well documented.

The [MTA’s M1 timetable and map](https://www.mta.info/document/7501) provided a reference for downtown Fifth and uptown Madison service. [NYC DOT](https://www.nyc.gov/html/dot/html/motorist/motorist.shtml) provides the default 25 mph reference. **Waypoint, its operator, its three services, the platforms and the schedules are fictional.** The game uses a uniform limit, a continuous curb lane, tailored turnarounds and simplified signal programs. Real turning permissions, stop positions, signs, hours, individual limits and lane rules vary. This map is for play.

| Input | What survives in the game |
| --- | --- |
| [NYC Street Centerline](https://data.cityofnewyork.us/d/inkn-q76z) | Cross streets from East 57th through East 97th. The extract contained 464 segments. One selected segment per cross street provides spacing, width and direction. |
| [NYC Building Footprints](https://data.cityofnewyork.us/d/5zhs-2jue) and [field definitions](https://github.com/CityOfNewYork/nyc-geo-metadata/blob/main/Metadata/Metadata_BuildingFootprints.md) | 2,103 input features. Filtering and simplifying the outer rings leaves 1,341 building masses in the geometry file. Roof height, ground elevation and approximate construction era guide the skyline and facades. |
| [NYC Open Data technical standards](https://opendata.cityofnewyork.us/wp-content/uploads/NYC_OpenData_TechnicalStandardsManual.pdf#page=6) | Data attribution and reuse context. This independent game has no affiliation with the city or transit agency. |

**Pinned geometry.** [survey.mjs](../scripts/survey.mjs) rotates a local tangent plane along Fifth, using Fifth and East 59th as the origin. The x coordinate increases toward Madison. The z coordinate increases downtown. Street widths and heights are converted from feet to metres. Building vertices are stored in tenths of a metre relative to a local center. A sliding median of nearby ground samples, followed by a three-point smoothing pass, gives the longitudinal road profile. The coach, kerbs, trees, traffic and architecture share this datum.

[The shipped survey](../src/manhattan/survey.json) contains 41 street rows and building outlines in 114,770 bytes. A normal checkout builds offline from these values after dependencies are installed. There are no live map lookups, Street View downloads, player locations or external map keys. Local clearance adjustments and omitted lots make space for original landmark models. The simplifier discards courtyard rings. Smaller storefronts, pavement markings, interiors, lights, people, cars and trees are interpretations.

**Rebuild only when updating the geography.** On a separate branch, use `node scripts/survey.mjs --download` to place fresh GeoJSON in ignored `captures/survey/` and regenerate the compact file. For a second pass against those same inputs use `node scripts/survey.mjs`. An upstream update can change the digests. Check changed streets, units, road direction, grade, landmark cutouts and collision clearance before replacing the pinned version. Run `npm run test:manhattan` and compare matching camera positions with the previous build.

| December 2026 snapshot | SHA-256 |
| --- | --- |
| roads.geojson | `b19dd53336ee40456184cc20b6d3cc296072f4cba079212b2c56c12f9a941751` |
| buildings.geojson | `c68eb95dacd4ed1ccaac2fea46f688226186deafa2b78a80f49b05d5056b6015` |
| survey.json | `ffdcb65725e7244be39f0c012e95470ca024d9f4893ea688f246781638007306` |

## What you can recognize

The [street models](../src/manhattan/landmarks.ts) are hand-built geometry. The block renderer in [architecture.ts](../src/manhattan/architecture.ts) fills the surrounding streets. These are stylized, street-level architectural studies. A stop named for an attraction can mark a walk from the stop. It does not imply a full model of that destination or its interior.

| East 89th | East 82nd |
| --- | --- |
| [![Looking across the avenue to the Guggenheim’s curved bands](media/manhattan-guggenheim.jpg)](media/manhattan-guggenheim.jpg) | [![The entrance arches to the Met beside a moving coach](media/manhattan-met.jpg)](media/manhattan-met.jpg) |

- On Fifth, look for the roofline of the [Warburg mansion](https://shop.thejewishmuseum.org/jewish-museum-warburg-mansion-magnet.html), the [Carnegie mansion and garden](https://www.cooperhewitt.org/entertain/), the climbing bands of the [Guggenheim](https://www.guggenheim.org/wp-content/uploads/2025/09/Social-Narrative_School-Visits-2025.pdf#page=3), and the staircase, columns and arches at [the Met](https://www.metmuseum.org/press-releases/the-great-hall-of-the-metropolitan-museum-of-art-2010-general-information).
- Farther downtown, the [Frick](https://www.frick.org/sites/default/files/pdf/press/frick-image-sheet-building-exteriors-october-2024.pdf#page=1) gives way to the park edge, the hotel and [Grand Army Plaza](https://www.centralparknyc.org/locations/grand-army-plaza).
- On Madison, watch for the projecting floors of the [Breuer Building](https://www.sothebys.com/en/articles/a-first-look-at-sothebys-new-home) and the tower of [the Carlyle](https://www.rosewoodhotels.com/content/dam/rosewoodhotels/property/the-carlyle-new-york/en/documents/press-kit/RWCAR-Fact-Sheet.pdf#page=2).

## From dispatch to the last stop

| Question | Implementation |
| --- | --- |
| How does a street become a drive? | [line.ts](../src/manhattan/line.ts) composes two one-way legs and two cross streets from a north and south limit. [schedule.ts](../src/manhattan/schedule.ts) builds the stopping marks, a timetable including dwell allowance, 64-second signal cycles, sight distance and a preview of the bend. |
| What carries the weight? | [Vehicle dynamics](../src/bus/physics.ts) integrates steering, tyres, braking and suspension. [Driveline](../src/manhattan/driveline.ts) adds four forward ratios, revs, a brief torque dip, compressor hysteresis and low-air protection. [The dials](../src/bus/dials.ts) follow the same readings. Calibration is fictional. |
| Who steers? | [The instructor](../src/manhattan/instructor.ts) assists only when selected. Wheel assistance aims ahead from the rear axle. Pedal coaching requires forward input. Independent emergency braking checks occupied or imminently occupied crossings. The emergency command overrides simultaneous pedal demands. |
| What moves around the bus? | [Traffic](../src/manhattan/flow.ts) follows leaders, respects the signals and leaves merging room. [Fleet](../src/manhattan/fleet.ts) places the cars, vans, taxis and cross traffic and handles vehicle contact. [Crossings](../src/manhattan/crossing.ts) supply timed pedestrian paths. This is corridor traffic with authored routes, limited interaction and simplified visibility. |
| Why will the doors stay shut? | [Berthing](../src/manhattan/schedule.ts) checks the two actual doorway positions, yaw, lateral motion, speed and distance along the lane. [Duty](../src/manhattan/duty.ts) waits for the riders, closing leaves and pneumatic release before allowing propulsion again. |
| Where is the driver? | [Evelyn](../src/manhattan/operator.ts) moves at the column. [Service](../src/manhattan/service.ts) handles the cameras, mirror, shoulder checks, sign-on, pause, handoff and return. [Pre-trip](../src/manhattan/check.ts) tests live indicators, stepwell and air draw. Road time includes inspection. Service time excludes it. |
| What can you hear? | The mixer reacts to speed, tyre slip, engine revs, contacts, indicators, doors and fares. [The PA](../src/manhattan/publicAddress.ts) calls the stops on your actual timetable. Silas and the regulars give it room to speak. If the recording is missing, an installed English voice can cover the stop name. Captions work in silence. |
| What can be compared? | [Meter](../src/manhattan/meter.ts) records one row per call, with passenger and handling data, time at red, assistance used and curb position. [Records](../src/manhattan/filing.ts) stores up to 30 completed runs and their discoveries locally. Older records without samples still display. |
| What happens on interruption? | [Relief](../src/manhattan/relief.ts) checks a bounded local save and reconstructs the roster from the seed. It restores served stops, seats, inspection offset, air pressure, counters and clues at a completed boarding. It realigns the bus and starts fresh traffic. It does not reproduce the exact physics frame. |

### The rule for strange passengers

[Manifest](../src/manhattan/schedule.ts) draws at most one unusual fare on an eligible duty. The chance of a candidate is 47%. The passenger walks up in an ordinary coat. [Saloon](../src/manhattan/coach.ts) uses the same seat and motion for both appearances. Only the passenger mirror and cabin view can reveal the other figure. It disappears before the passenger steps out.

[Shift notes](../src/manhattan/notes.ts) chooses one thread at dispatch. A visitor can bring a case or invitation. Without a visitor, an eligible service has an 8% chance of the case, a 16.5% chance of a letter, and otherwise stays quiet. After completing a shift with a recorded visitor or discovery, the next run is quiet. Lingering at a red light never rerolls an encounter. A normal reminder request rolls separately. There is no score bonus for pursuing the mystery.

Eight invitations point to existing activities, including the miniature tram, print shop and hatbox. The full story and its progression are still available from the depot. The 1936 case generates three timecards and an offset clock, with a single consistent answer. Three actual stops yield the evidence. [The paper in the tray](../src/manhattan/clip.ts) waits for the driver. Missed pickups never award evidence.

## Results you can reproduce

Run `npm run test:manhattan` with Chromium installed. It exercises 1,600 seeded manifests, mathematical dry and wet circuits, drivetrain pressure, the running sheet, a real series of UI visits, a rainy checkpoint reload, a reminder, an invitation, evidence and an incorrect answer followed by a correction. Across the 1,600 **eligible** manifests the test observed 619 visitors, 344 cases and 1,163 reminder requests. These counts describe this deterministic sample before applying the next-shift cooldown.

The following [browser runs](../tests/avenues.mjs) held forward input with steering and pedal coaching enabled, explicitly operated the doors and requested closing promptly. They advance fixed simulation steps faster than wall time. Use them for regression comparisons. Human times will vary.

| Duty | Seed | Conditions | Elapsed | Boardings | Precise calls | Within time window | Grade |
| --- | ---: | --- | ---: | ---: | ---: | ---: | ---: |
| 13M | 7 | Afternoon | 10m 09s | 22 | 12/12 | 10/12 | 98 |
| 13P | 5214 | Rain at dusk | 12m 11s | 24 | 13/13 | 13/13 | 100 |
| 13L | 72612 | Late service | 20m 49s | 41 | 24/24 | 24/24 | 100 |

Together the runs had 49 precise calls and 87 completed rides. There were no missed stops, red-light violations, rough moves, contacts, recoveries or recorded speeding seconds. The short run leaves two timing errors visible. We did not widen the scoring window to absorb them.

**A useful rejected tuning.** The first assisted runs recorded 11 rough moves. At occupied crosswalks a routine braking curve aimed 1.15 m before the line and sometimes entered the emergency envelope. The target now sits 2.71 m back. The intervention distance and passenger comfort threshold are unchanged. The [numerical regression](../tests/manhattan.mjs) checks separation before the [gameplay test](../tests/avenues.mjs) counts jolts.

**Limits.** Weather and traffic are seeded or preset. The facade generator does not recreate individual shops from photographs. A lamp post or tree can pass between a trailing camera and the coach. The driving corridor has simplified junctions, limited cross traffic and seated passengers. Some encounters still require choosing their original mode. Physical steering wheels, transit accessibility equipment, long sessions on handheld hardware, independent audio review and platform packaging remain on the [roadmap](roadmap.md).

## East side of Central Park

The three rings in [the park survey](../src/park/survey.json) trace the [NYC Planimetric Database hydrography](https://data.cityofnewyork.us/d/pjs3-c3z5). The [street centerline](https://data.cityofnewyork.us/d/inkn-q76z) extract supplies 128 segments of paths and drives. [The converter](../scripts/park.mjs) projects both sets onto the same tangent plane as the route, in decimetres. First build the avenue survey. Then run `node scripts/park.mjs --download` for hydrography, or omit `--download` to rebuild from both cached files. The two SHA-256 hashes at the time of this build are `9301fab0d58ecc68c091e148c11645d72c715caab2f84a0e2b28eb6937218a2a` for hydrography and `b19dd53336ee40456184cc20b6d3cc296072f4cba079212b2c56c12f9a941751` for streets. Newer city extracts can differ.

Three reference points from the Central Park Conservancy help distinguish the places along the west window.

* The [Reservoir](https://www.centralparknyc.org/locations/reservoir) curves away from the first stop at East 95th. That call is now named Reservoir walk. [Engineers’ Gate](https://www.centralparknyc.org/locations/john-purroy-mitchel) belongs at East 90th, five blocks farther south. The original v3 images and film retain their earlier captions.
* [Conservatory Water](https://www.centralparknyc.org/locations/conservatory-water), the model boat basin, is a short walk from the 73rd Street call.
* [The Pond](https://www.centralparknyc.org/locations/the-pond) is near the turnaround at the south end of the park.

This is a walkable section of the east side. The topography, flat water levels, vegetation, park furnishings, links from the gates, model-yacht promenade and truncated transverse are authored for the game. It does not simulate all of Central Park. The operator’s walking limit remains west of the boathouse and crosses the two larger bodies of water. [Park tests](../tests/park.mjs) check the locations, shoreline grade, entrance clearance and the surface followed by the driver.

The distant skyline uses a second [NYC Building Footprints](https://data.cityofnewyork.us/d/5zhs-2jue) extract. [The skyline converter](../scripts/skyline.mjs) retains 648 coarse roof volumes in the Upper West Side and Midtown. Rebuild with `node scripts/skyline.mjs --download`. The cached GeoJSON has SHA-256 `f62c37063501f22c92cc2439de933ab4b2a7040184c9a71f96da2c10b109d3d8`. The wall colours, windows, stepped tower shafts and paired crowns are interpretations for the distant view. The buildings across the park are scenery outside the walking area.

East Drive follows the [counterclockwise cycle direction](https://www.centralparknyc.org/activities/guides/bicycling) past the Reservoir. Runners follow the separate waterside loop. The lengths of individual excursions, pedestrian lanes, markings and times of day are interpretive. On the path take a few steps toward a rider to see the steering response. At the current distance the tyres, crank and boots all use the same travelled metres. [The passing check](../tests/trackside.mjs) parks an observer in 28 places and looks for abrupt jumps, feet leaving a pedal and riders taking shortcuts through the observer.

## Traffic beyond the bus lane

Turn east at 88th Street on foot. The car leaving Fifth can pass Madison, turn north on Park and come back a block farther up. The [side street circuits](../src/manhattan/crosstown.ts) pair westbound and eastbound legs from the measured survey. They reserve the eastern curb lane on turning blocks and avoid both bus turnarounds. There are 15 or 16 circuits, depending on the service. No traffic feed is required. The exact paths, signal plans, left-turn permissions and number of drivers are fictional.

The turning driver reads the current signal, how long it will take to reach the line, the distance occupied by the previous car and the positions of people about to enter the turn. On a break, the player can cause a queue to form and then clear it. [Cross-street tests](../tests/crosstown.mjs) check the four corners of a van and its flanks against pavement limits, queue spacing, abrupt stops, pedestrian contacts, intersection conflicts and disappearing cars. [The right-of-way run](../tests/right-of-way.mjs) places the operator in front of traffic on three different lanes. [Museum visit](../tests/museum.mjs) checks the route from the stepwell to the Guggenheim and back by way of the marked crossing.

**Corners.** The short routes still run in a full district. All 76 junctions on Fifth and Madison share an underlying cycle. At 72 non-turning intersections the [crossing heads](../src/manhattan/pedHeads.ts) show a walking figure, a flashing hand with the remaining seconds or a steady hand. The figures at opposite ends refer to the same walk. The [timing test](../tests/ped-signals.mjs) checks clearance on the route, off it and across negative simulation times used to warm up the cars.

**A blocked lane.** An impact frees a vehicle from the scheduled traffic column. Its pose, velocity and rotation then come from the contact solver. Nearby traffic brakes for its new position. The impulse can travel through a second or third vehicle and reach a storefront. The [incident tests](../tests/incidents.mjs) cover this transfer, braking room and kinetic energy. Physical dents last through a camera change or a walk around the block. Calling for a recovery with R clears nearby wrecks obstructing this coach. Mr. March can request the same help after a sustained stop. A red light close to the bus takes priority. [Recovery test](../tests/street-recovery.mjs) checks a blocked lane, an unrelated distant wreck and the next departure. A recovery is immediate and counts on the driving record. There is no animated tow crew.

**What to look for.** At a red light, walk alongside a stopped taxi or van. Look through the windshield at the driver's face and hands. Watch the driver look into the bend as the indicators cycle. Cars parked by the pavement are empty. These moving interiors have a limited drawing distance. [Motor pool](../src/manhattan/motorpool.ts) batches vehicles, wheels, glass, occupants and number plates, switching to a lighter shell for distant traffic. A collision gets its own deformable body.
