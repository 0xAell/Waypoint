# Waypoint · Where to take the service next

Keep the three ways to travel connected. Review [the current game](waypoint.md), the [street operator’s notes](operator.md) and the [onboard displays](album-saloon.md) before changing the service.

| Priority | Question to answer | How to check |
| --- | --- | --- |
| Passenger | Can a first-time rider find a ten-minute trip and see the whole ride without reaching for a control? | Start at the depot on a narrow phone, choose a time and take a window seat. Watch one complete return to Manhattan. |
| Driver | Does a recurring passenger feel like someone you’ve seen before? | Follow a passenger through the queue, past the front mirror and onto a seat. Check their exit and the next boarding stop in both directions. |
| Letters | Can you read the story without losing the most important gesture? | Check both in-world displays in reduced motion and at the closest TV seat. Read every new letter with its visitor close-up. |
| Story | Do Evelyn, Pip and Nell remember the same journey? | Return to the passport after a delivery, a street duty and a new stop. Check the stamp, its print, the suggested trip and the save after a reload. |
| Archive | Can a visitor follow any film link back to the right bus? | Regenerate the route index, test the catalog and open the corresponding shelf entry. Keep unreleased studies out of the active timetable. |

The following driving plan dates from the Through Service edition. It still covers the real roads, the coach, pedestrians, accessibility and release testing.

## The street service

[Drive Museum Mile](https://0xaell.github.io/Waypoint/#13M) · [Current build and source notes](manhattan.md) · [Operator’s handbook](driver.md) · [Production log](progress.md)

**Design test for every change**
Would a shift still be interesting if nothing supernatural happened? A good run should feel satisfying because you read the lights, judged the stop, kept your passengers comfortable and brought the bus back on time. A single impossible passenger in an otherwise ordinary city is enough.

## After Through Service

Read [the Through Service notes](through-service.md) first. Start with a [stationary steering drill](https://0xaell.github.io/Waypoint/#wheel), drive one full 13M shift and ride one as a passenger. Record the browser, input device, seed, visibility and stop number with any report.

1. **Check steering on hardware.** In `src/manhattan/column.ts` and `src/manhattan/palm.ts`, compare a real wheel and pedals with touch and keyboard. Check a cold start, slow turn, held lock, quick reversal, disconnect and seat change. Record dead zone and the physical angle at each quarter turn. Watch for the near hand hiding the horn and for a false centre after a full revolution.
2. **Test service in a real street rhythm.** Repeat the same congested stop with assist on and off. Compare mirror visibility, clearance, passenger wait and comfort. Save a short input replay when the driver cannot see a hazard before contact.
3. **Check continuity from the saloon.** During a seeded run, leave the seat, alight, reboard and take over after the weather changes. Follow one passenger, their fare and their destination. A passenger story should survive each handover without resetting the stop or repeating a line.

## Manhattan Duty design backlog

The sections below preserve the original Manhattan Duty proposals and numerical targets. Through Service implements some of them. Check the current game and tests before opening a new task. The [Manhattan survey](manhattan.md) records the earlier baseline.

## What to protect

1. The street outside is ordinary New York. Keep real scale, right-hand traffic, clear windows, plausible speed, period-consistent signage, and a believable driver at the wheel. From the pavement, even a handover to March should look ordinary.
2. A person on the sidewalk gets on as a person. Their other appearance belongs to the passenger mirror or the cabin. A look away is stronger than a transformation effect. Keep both identities attached to the same seat and fare.
3. **Do not interrupt a moving driver with a story choice.** Papers can wait. A parked driver can ignore everything, walk down the aisle, return to the same service, or choose a separate Alderwick game at the depot.
4. Story, Night shift, Free drive, the bridge, photography, journal, collection, flying, and the small games keep their own entry points. Extend invitations into that work. Never make somebody redo a delivery to keep a route unlocked.
5. Preserve offline play. Do not require a map key, live traffic service, account, cloud save, paid remote voice, or background location. Never import a street photo or a brand mark without a distribution right. Keep build, game and benchmark data separate.

## First working session

- [ ] Read [street survey](manhattan.md#the-survey), [physics](physics.md) and [the two interiors](alderwick.md). Run `npm ci`, install the Playwright Chromium build, then run `npm run test:manhattan`. Start with `npm run dev` and the `#13M` link on the printed local URL.
- [ ] Drive one manual afternoon and one wet duty with both aids. Export the stop list from each and make a note of the approach that felt least fair. Repeat without UI using the same line, seed, weather, load and input trace. A random run alone cannot distinguish a physics change from traffic luck.
- [ ] Start with **D1**. It gives everybody else a way to reproduce a complaint. Add a failing replay before making a handling change. Keep the shortest useful input trace. No personal data or full session video in a fixture.
- [ ] Put one measurable improvement in the next build. Include before and after clips from the same lens, one written observation and a reason to revert if the trade-off is poor. Run the route suite again, then the complete and standalone tests.

## 1 · Driver, suspension and brakes

| Ticket | Work and first source files | Acceptance test |
| --- | --- | --- |
| D1 · Input recorder | Add a development-only recorder at the 60 Hz simulation boundary in `src/main.ts` and `src/manhattan/service.ts`. Capture seed, survey digest, build, aids, sky, driver axes, discrete actions, focus changes and shelter stops. Store periodic hashes of state and a compact human-readable diff on divergence. | Replay the three reference shifts plus one failed approach twice at 30, 60 and 120 Hz render rates. Counts and incidents must match. Report first divergent tick and position error. Make a second test crossing a checkpoint. |
| D2 · Comfort | Inspect `instructor.ts`, `duty.ts` and `src/bus/physics.ts`. Log service demand, emergency demand, grade, tyre force, speed, steering rate, suspension travel and jerk at each pulse. Distinguish a late yellow, an emergency stop and an ordinary berth. Start coasting farther upstream. | Recheck empty, half and full buses on both surfaces. Reduce avoidable jolts without relaxing the stop envelope, hiding acceleration or changing a scoring threshold to make tests pass. No pedestrian contact, stop line violation or new skipped stop. |
| D3 · Pneumatic system | Extend `driveline.ts` with separate supply, service and auxiliary volumes. Model pedal application, release lag, load-dependent rear pressure, compressor hysteresis, and leak-down during layover. Keep the working PSI and rpm needles. Split primary and secondary pressure indications using the new volumes. Use a published reference or document the fictional calibration. | Holding a brake does not consume a fresh application per tick. Repeated applications deplete air. A low reserve is audible and visible, propulsion inhibits at the intended threshold, and a restart restores the reserve exactly once. |
| D4 · Powertrain and grade | Split converter slip, ratio selection, engine braking, retarder and final drive. Use an explicit selector and interlock. Check idle creep, hill hold, reverse speed and lift-off response. Resolve driven-wheel slip before applying longitudinal force. | With the same throttle trace, a fully occupied bus takes longer uphill. Reverse cannot engage at road speed. A long descent works without the coach pumping the brakes. Check the original bridge and free-drive stopping distances separately. |
| D5 · Tyres, body and mirrors | Use measured track, wheelbase, tail sweep, ride height and doorway offsets in one vehicle definition. Derive driver eye point, contact patch and mirror frusta from it. Extend the bracket-key shoulder checks to a configurable head check with an adjustable seated height. | At full lock the wheels, mirrors, rear corners and stop poles agree with their collision envelopes. Overlay the wheel tracks on 79th and 96th in the debug build. Test tall and short drivers at 16:9, 4:3, ultrawide and portrait. |
| D6 · Walkaround | Build on `check.ts` and `flashers.ts`. Add a parking brake hold test, lamp and wiper observation, tyre and mirror inspection, optional defect report and a replacement coach. Keep quick sign-on. | One planted fault appears in the right physical location. Reporting it gets a serviceable coach without starting the passenger clock twice. A healthy inspection never produces a failure. Only explain simulated controls, never certify real vehicle readiness. |

**Stop the release** if a safety assist silently overrides a held manual brake, an open door admits torque, movement continues behind a pause sheet, or the brake coach can drive itself away without a demand from the player.

## 2 · Boarding is part of the simulation

### P1 · Door zones and accessible boarding

- [ ] Give the driver independently operated front and rear leaves. Place entry, threshold, paid area, standing area and alighting zones in bus-local coordinates. Start with `coach.ts`, `src/bus/stepwell.ts`, `src/passengers/rider.ts` and `src/passengers/boarding.ts`.
- [ ] Add a visible mirror check, a doorway obstruction state, and a release to reopen. A closing request remains a request while a person occupies a swept volume. A late runner can wave, never intersect a closing leaf.
- [ ] Build a folding ramp with a real hinge, kerb contact, slope limits and required clearance. Keep the interlock through deploy, boarding, securing, alighting and stow. Model a seated rider with room to manoeuvre and a companion. Check each wheel against the ramp and footway. A narrow stop must offer a safe reposition.
- [ ] Test a curb outside the allowed range, an occupied wheelchair bay, a passenger reversing direction, resuming during securement, and a wet night with a full saloon. The same rider must have one space, one fare and one exit throughout. Give the player enough timetable slack. Never penalize serving an accessibility need.

### P2 · Ordinary people with destinations

- [ ] Generate a small weekday and weekend population before service. Tie origins and destinations to museum openings, work shifts, rain and time of day. A rider who exits should continue toward a plausible doorway or crossing. Cache pedestrian figures beyond the closest block.
- [ ] Replace fixed boarding gaps with distribution tests for bags, family groups, slower walkers, an unreadable card and people who yield a seat. A second tap cannot double-charge. Exiting riders should not pass through the boarding line.
- [ ] Add stop requests and **optional** stops where neither pickup nor alighting is expected. Preserve mandatory timepoints. Never mark a deliberate pass as a missed pickup. Test a request made immediately before the last safe braking point.
- [ ] Extend passenger faces and silhouettes with varied posture, footwear, coat closures, bags and carried umbrellas. Give each person a stable identity for the trip. Contact sheets should show clear eyes, natural hands and planted feet across 20 close passengers under all lighting conditions.

### P3 · Operational variation

- [ ] Start with a single change per duty, such as a delivery van blocking part of the bay, a longer group boarding, a detour signed one block in advance, or an early relief. Sample at dispatch, persist the choice and remain deterministic after reload.
- [ ] Define a state chart for detection, driver response, safe resolution and timeout. Signal a merge, yield to an approaching car, pull back in and deploy the doors at a temporary flag. Never spawn a vehicle within stopping distance.
- [ ] Build a transparent dispatch radio queue. A stop announcement, a critical air warning and ordinary conversation cannot compete. Every operational instruction needs a reading-time test and a quiet equivalent. A driver who misses the message can find it in the log.

## 3 · New York in enough detail to recognize the block

### W1 · Fix the largest geometric errors first

| Location | Work to verify against current evidence | Evidence for review |
| --- | --- | --- |
| Fifth and 96th, reservoir approach | Edge of the park, gate piers, transverse entrance, direction of each lane, turn permissions and refuge geometry. Separate a fictional turnaround from any legal real-world maneuver. | Eye-height approach at 150, 60 and 15 m plus a swept-path plot. |
| Fifth and 89th | Correct the relationship of the Guggenheim drum, glass band, lower wall, annex, entry overhang and neighboring lots. | Same focal length looking north and south, compare the skyline and entry height. |
| East 82nd, Met | Check steps, fountain basins, facade bay widths, banners, columns, vendors, taxi activity and the view from a curbside seat. | A profile showing the rider’s line of sight through the bus as well as an unobstructed street view. |
| Fifth and 70th to 59th | Survey the Frick garden wall, park entrances, zoo boundary, plaza footpaths and the actual turn geometry at Grand Army Plaza. | Check the sequence visible while driving with the HUD off. A distant building must not be advertised as directly visible through a wall of trees. |
| Madison and 75th to 92nd | Check the Breuer’s projecting mass, Carlyle roofline, limestone townhouse entrances, flagpoles, canopies, the Carnegie mansion and the Jewish Museum. | A matching set of afternoon and wet dusk photographs of the build, including shop interiors and a side street. |

- [ ] **Survey provenance.** In `scripts/survey.mjs` record a retrieval timestamp, endpoint, license link, geographic extent, projection, raw count and sorted digest. Report added, removed and changed lots in a review file. A new survey should not move a corrected entrance without review.
- [ ] **Road network.** Collect lane count, one-way arrows, actual curb offsets, lane-time regulations, crosswalk widths and turn restrictions. Represent junctions with explicit connectors and conflict areas. Replace averaged cross-street elevations with separate samples at each end. Classify every turn as verified, fictional or unsuitable for a bus.
- [ ] **Source the reference responsibly.** Prefer public agency diagrams, licensed street-level panoramas and photographs made for this project. Record author, date, direction, rights, and what was inferred. Keep third-party imagery out of distributable assets unless the license allows it. Do not stream live maps during a shift.
- [ ] **Intersections.** Start with `signals.ts`, `crossing.ts`, `fleet.ts` and `flow.ts`. Model yielding right turns, a legal left-turn gap, waiting taxis, cyclists in the blind spot, cross traffic on both sides of the park entrances, and a pedestrian finishing after the phase changes. Replay 200 cycles at each complex junction. No two conflicting movements get a simultaneous right of way.
- [ ] **Continuity.** Keep a small overlap between visible districts. Do not teleport cars within sight of an exterior camera or a mirror. Run a 360° look at each stop and record popping, floating furniture, blocked signs and impossible shadows. Keep stable night window patterns per address.
- [ ] **Weather.** Make direction of light and wetness evolve gradually with the route clock. Let spray, surface drying, headlight reflections, rubber grip and wiper cadence share one source of truth. Preserve a reduced-motion setting that never hides signal status.

### W2 · Pick the next route after the first corridor meets its targets

1. Compare a short crosstown link near the park, an extension farther down Fifth, and a second city against the same criteria. Score the availability of street and height records, legal imagery, route evidence, elevation, distinctive landmarks, street width, production cost and offline size.
2. Build the hardest two blocks first, including one real turn, passenger stop, conflicting movement and hero view. Test on a constrained device before adding more blocks.
3. A new route needs its own dispatch strip, left/right traffic rules, units, front blind, stop pronunciation, approach diagrams, timetable with recovery, persistent ID and source ledger. Require a drive from end to end in both weather extremes and a user-facing statement about any fiction.

## 4 · Keep the unusual things inside

**Existing rule to test before editing.** A new passenger list can contain at most one hidden guest. On the following completed duty, the last recorded visit or note forces a quiet run. A routine reminder is independent. Standing at the pole never rolls again. Check `schedule.ts`, `notes.ts`, `coach.ts`, `filing.ts`, `clip.ts` and `src/story/journey.ts` together.

### S1 · Invitations that can wait

- [ ] Switch persisted story references from numeric offsets to versioned, permanent keys **before** extending the list. Keep an explicit table of the eight launch keys, test old records, and confirm that reordering the menu never turns a library request into a hat delivery.
- [ ] Track accepted, deferred, declined, visited and completed states. Defer an envelope to the end of a shift without sacrificing its contents. Let a player switch off unusual business on a particular run. Never change the normal timetable, score or unlocks for declining.
- [ ] Tie each invitation to one in-world object and a time window. A wet footprint can point to a lending card. Two missing letters on a transfer can identify a newspaper issue. One of Nina’s photographs can show an impossible depth of field inside a locked bus. Keep exterior signage, passengers at the curb and all street reflections credible.
- [ ] After every new hook, test walking to it, cancelling on the way, taking it while an old quest is half solved, returning to the wheel, and reloading both before and after completion. Compare passenger identities, clock, row, precise stop target and collected items.
- [ ] Make the cabin feel inhabited even without input. A reader turns a page. Moss counts coins. The trolley shunts at a siding. The newspaper arrives when a destination changes. Give actors route reservations so they do not stand in one another or obstruct the aisle.

| Existing work | Ordinary trigger to prototype | Guardrail |
| --- | --- | --- |
| Finch, folding timetable, tiny tram, Miss Linnet | A damaged fare, a torn schedule, change in the tray, a feather on a sleeve | Preserve the current eight launch invitations and earned stamps. |
| Library, tea service, porter, Nina’s camera | A return slip, a saucer, a lost bag, a physical print | Never require a personal photograph or use the device camera. |
| Penny’s parcels and the five postal boats | A misdirected sack at the final stop | Offer a short walk before a flight. Keep existing boat progress. |
| Repaired clocks, market, lighthouse and ticket press | A returning rider notices a past repair | Change one detail the next day. Never silently undo a completed errand. |
| Postcards, album, listening shelf, three endings | An infrequent letter after a completed shift | Keep readings, captions, photographs and prior endings independently accessible. |

### S2 · From one deduction to a continuing case

1. Preserve the 1936 inspector puzzle as a self-contained first file. Record the facts the player has actually found, their current hypothesis and any discarded explanation. A skipped stop must not silently award evidence.
2. Prototype a second, fictional case about two copies of the same ticket. One clue comes from an ordinary transfer, the second from a witness on the bus, and the third from its interior print shop. All people, firms and evidence are fictional. No real museum or city worker becomes a suspect.
3. Use a constrained generator with a single solution and at least one tempting false inference. Write an independent enumerator. Run 10,000 seeds, count solutions and test boundary times, midnight and saved partial files. Reject ambiguous puzzles instead of adding a hint that hands out an answer.
4. Give the case an optional quiet conclusion with the witness, a readable correction when the hypothesis is wrong and an archive entry that explains each inference. No chase, no graphic scene and no interruption during live traffic.
5. Measure frequency across 1,000 consecutive duty pairs, including abandonment and recovery. An idle hour, repeated door input, pause, loading a save and revisiting a witness must never create additional draws. Publish observed distributions in a test artifact.

## 5 · Street-level production quality

**Art and motion.** Start from close views of the stepwell, upper mirror, hands, a single passenger and a brick storefront. Lock a believable height reference. Check the reach from shoulder to the wheel across full lock, the operator’s view past the left pillar and the free hand clearing the farebox. Add rubber folds, worn seat edges, rain-darkened hems and differentiated shoe soles where they survive at playing resolution. Make one block exceptional before spreading changes throughout the corridor.

**Audio.** Capture and clear rights for an original local set of door, retarder, compressor, tyre, indicator, ventilation and side-street sounds. Attach them to contact, speed and room geometry rather than a repeating soundtrack. Add consistent human direction for Evelyn, an offline alternative for stop announcements and the remaining six Clock Market readings. The operating system voice must remain optional. Store cue ID, author, take, duration, transcript, loudness and rights beside the script. Verify mute, captions, bus/interior transitions, voice priority, reduced volume and recovery after sleep. Use disconnected outputs for automated tests. Schedule a separate listening session only with a willing tester.

**Input and access.** Put all city hints through the binding resolver. Offer separate steering, pedal, sightline, text and contrast presets. Add a steady driver camera and a button to look at each mirror without simultaneous gestures. Verify all tasks with keyboard alone, a single stick, touch on both orientations and a remapped controller. Test disconnect while reversing, a rotated phone at a stop, 200% text and a keyboard-only trip into and out of the archive. Preserve the display of actual signal words alongside color.

**Storage.** Bundle the independent driving log and curbside checkpoint into a versioned optional section of the existing backup format. Show a preview of what will be replaced. Validate all nested values. Preserve legacy story-only imports and any unrelated driving save. Test a full browser quota, two tabs, corrupted JSON, invalid seat assignments, denied storage, an interrupted write, and a successful round-trip to a second machine. A checkpoint should eventually store the traffic queue, intersection phase, damage, helpers and view. Keep the current conservative recovery behavior until all of those can resume safely.

## 6 · Performance, validation and release

| Gate | Proposed target | Measurements to attach |
| --- | --- | --- |
| Desktop | 60 fps target, 95th percentile under 22 ms on the named reference machine during steady driving | Hardware, browser, resolution, route, seed, aids, moving/parked, mirror and reflection settings, frame percentiles and worst frame. Warm caches and cold starts separately. |
| Handheld | Stable 30 fps on a physical mid-range phone with economy settings, readable controls and no lost touches | A 20-minute thermal run in rain, split screen if supported, screen lock, resuming during boarding and a capture of any texture failure. Emulation alone does not pass this gate. |
| Memory | After five street / cabin / depot trips, object counts settle rather than growing per trip | Renderer geometries, textures, materials, programs, live rider count and heap after collection. Check pooled vehicles and detached documents in particular. |
| Offline | Standalone HTML works in a fresh browser with network disabled | Drive, change direction, solve a case, visit an interior, save, export and import. No requests, broken fonts, missing audio, black mirrors or dependency on a dev server. |
| Accessibility | Essential cues are visible without sound. Essential controls remain operable with remapped bindings | Captions, focus order, large text, tactile alternatives, reduced motion and safe areas in every menu and guide. |
| Regression | Run the real application in addition to deterministic math checks | `npm run test:manhattan`, `npm test`, `npm run test:portable` and `npm run test:trailer`. Verify a fresh public URL, an old save and an offline restart. Log actual failures, do not call a skipped engine a pass. |

### Desktop storefront work, after the web build

- [ ] Choose the runtime only after comparing memory, cold start, graphics recovery, offline media, controller support and local saves on clean macOS and Windows systems. Investigate Linux and a physical Steam Deck. Choose the least access necessary. Keep native code small and restrict navigation, downloads and arbitrary filesystem access.
- [ ] Package a signed, notarized Mac build and a signed Windows build with pinned toolchain versions, checksums, asset acknowledgements and a reproducible packaging job. Run outside the developer profile in a standard user account. Keep credentials and signing materials out of Git.
- [ ] Add a desktop-only bridge for optional cloud saves, controller glyphs, achievements and presence. Define conflict resolution first. Pulling the network cable or losing the overlay must never lose an active shift. The public web build must never depend on a storefront SDK.
- [ ] Run observed playtests with at least five first-time drivers, including a transit enthusiast and an accessibility tester. Measure time to first boarding, stops skipped by accident, misunderstood lights, unsafe merges, sickness, how often people notice the mirror and whether an entirely quiet run feels satisfying.
- [ ] Give testers a short route, a wet run, and a longer anonymous session. Ask where they were looking when they missed something. Preserve failures as fixtures. Fix recurring blockers, then repeat blind with new testers.
- [ ] Make a store reel in which a normal approach, opening, boarding and departure can be followed in real time. Show a mystery only after showing competent driving. Label staged camera shots. Complete content disclosures, licensing, privacy review, store questionnaire, depots, hardware requirements, refunds/support information and platform review before announcing a date.

## Handoff template for each pull request

```text
Problem observed by a driver
Build, machine, controls, line, sky, seed and exact stop
Reproduction steps and failing test
Smallest change that fixes it
Observed effect on driving, narrative and existing saves
Before and after measurements, with units
Media from the same camera and input sequence
Commands run and actual results
Known limitations, rollback and next open ticket
```

A release can be useful without passing the storefront gates. Name it accurately. The current deliverables are the playable browser and downloadable offline editions.
