# Waypoint · Through Service

[Drive 13M](https://0xaell.github.io/Waypoint/#13M) · [Try the wheel](https://0xaell.github.io/Waypoint/#wheel) · [Ride the long run](https://0xaell.github.io/Waypoint/#ride/13L/tour/limited) · [Watch the film](https://0xaell.github.io/Waypoint/through/) · [Field guide and offline game](https://github.com/0xAell/Waypoint/releases/tag/v0.1.1229)

## The turn at East 79th

[![Evelyn turns the key, selects Drive and feeds the rim through her gloved hands](media/at-the-wheel.webp)](https://0xaell.github.io/Waypoint/cab/)

Watch [At the wheel](https://0xaell.github.io/Waypoint/cab/) at **½ speed**. Follow the cream stripe past the watch. One glove carries the wheel while the other releases, slides ahead and closes around the rim again. A small correction near the apex should move the fingers only as far as the column needs. Neither arm should swing twice to take up the same correction.

[**Try the wheel drill**](https://0xaell.github.io/Waypoint/#wheel) to practise with the brake set. Pull the rim down on the left, return to centre, then repeat on the right. Check each quarter turn against the stripe and the live readout. Choose **Road** to stay in the same bus and continue with Curb school.

**To try the full shift**, start [13M](https://0xaell.github.io/Waypoint/#13M), select **Operator shift** and inspect the key to the right. Try selecting Drive with the parking brake set. Watch the selector settle, then try the turn signal, doors and horn. The road wheels hold their angle at rest under steering assist. You can still steer by hand. The [cab handbook](operator.md) explains the interlocks, actual steering wheel and pedal setup, and the optional yard inspection.

The hands follow the simulated column through 3⅓ turns. Each arm can leave the wheel for a particular control. A tap operates the mechanism immediately when allowed. The driver finishes the gesture in real time. Quick changes can share a reach. Reduced motion skips the extra reaches. The [contact tests](../tests/hand-contact.mjs) measure the model’s surfaces. The [turn test](../tests/rim.mjs) checks both operators, the horn and an assisted bend at East 79th.

## One shift, several ways to spend it

| Start here | Try this |
| --- | --- |
| [Curb school](https://0xaell.github.io/Waypoint/#school) | Judge the rear door as well as the front. Check your gaps and bring the bus level before boarding. |
| [By request](https://0xaell.github.io/Waypoint/#13M/local/request) | Watch for raised hands. Work a city run with no excursion. |
| [The water main](https://0xaell.github.io/Waypoint/#13M/works) | Ease around the temporary lane and check where the rear of the coach swings. |
| [A seat on the right](https://0xaell.github.io/Waypoint/#ride/13L/local) | March drives. Follow a rider from the platform to their seat. Stand up and ask for the next safe stop. |
| [Weekly roster](https://0xaell.github.io/Waypoint/#roster) | Compare your work across assignments. A ride with March is recorded separately from a solo drive. |

[![A public interior on the Manhattan walk](media/through/rotunda.jpg)](borough.md)

**On foot.** March waits when you get off. Press **Z** for the street guide. Visit one of the eight landmark interiors, take on a neighbourhood errand or sit in a shop. The [district notes](borough.md) cover all 1,341 public ground floors, the objects that break and how repairs work. Upper storeys and distant buildings remain scenery. The [street survey](manhattan.md#the-survey) explains the real geography behind these fictional services.

**On board.** The [company notes](company.md) cover the regulars, voices, fares, reactions and luggage. A paper in the tray can wait until you park. **Y** opens the [Long Aisle](long-aisle.md). Original saves and activities remain accessible from the depot.

**Away from the avenues.** Take the [Grand tour](https://0xaell.github.io/Waypoint/#13L/tour) across five settings on the same ticket. Try a separate [high water run](https://0xaell.github.io/Waypoint/#13M/tide) to feel the transition from wheels to buoyancy. The [landscape notes](elsewhere.md) describe the scenery, traffic and performance limits. These excursions follow the bus route. The street exploration district is in Manhattan.

## Reproduce the checks

Use Node 24, `npm ci` and `npx playwright install chromium`. Run each command from the repository root. Test drivers use deterministic inputs and muted browsers. Their results establish repeatability and clearance, without measuring player skill or guaranteeing a frame rate.

| Command | What to inspect |
| --- | --- |
| `npm run test:simulation` | Vehicle loads, brake circuits, steering, contact geometry, street objects and passenger state. |
| `node tests/control-pose.mjs` | Fingertip contact, reach and clearance at several steering angles. |
| `node tests/cab-sightlines.mjs` | Projection of the horn, hands and 24 rim points at 85 sizes with speech, touch controls and driving prompts. |
| `node tests/column-view.mjs` | Check 12 screen sizes, a touch drag from twelve to three, a full revolution, two quarter turns and return to the road under power. |
| `node tests/operator-cab.mjs` | Start up, use the switches, verify door and pedal access while passengers speak, then leave the seat. |
| `node tests/two-hands.mjs` | Touch steering and pedal input together, cancellation and reverse protection. |
| `npm run test:through` | Reload the older shift, return to service and collect five stamps on one journey. |
| `npm run test:streets` | Muted browser checks for the vehicle, streets, passengers, route choices and excursions. |
| `npm test` | Manhattan circuits and the original adventure, controls, graphics and sound checks. |
| `npm run test:portable` | Generate the standalone game and drive with the network disabled. |
| `npm run test:trailer` | Build and check the three cinema pages, captions and chapter controls. |

For the limited Grand tour validation run, the driver made 14 scheduled calls and carried 29 riders. The test uses assistance. Check the [road measurements](operator.md#road-tests) for individual braking and acceleration results.

## Make the footage and field guide

The shots use the running game with controlled inputs and cameras. The 88-second film has edited sound and captions. The 27-second cab study is silent, with a separate key track for the controls. Web playback uses 720p. Both release downloads are 1080p. The films are separate from the offline game.

Install FFmpeg and Chromium. Use a fresh capture directory and allow several GB for the numbered frames. For the short cab study, `--proof` checks the shots before recording.

```sh
node scripts/cab-reel.mjs --proof
node scripts/cab-reel.mjs
node scripts/through-film.mjs --frames --out=take4
node scripts/through-cut.mjs captures/take4
node scripts/through-stills.mjs captures/take4
```

Run `node scripts/loops.mjs` with the printed `cab-roll-…` or `cut-…` directory to generate the animated previews. The stills command writes the repository gallery. Keep any hand-picked frames you need before replacing them.

For the 12-page guide on macOS, install ReportLab and pypdf for Python 3. The print script uses the system Georgia and Courier New fonts. It builds the route cards from the simulator and checks the page layout.

```sh
node scripts/running-cards.mjs
node scripts/guide-art.mjs
python3 scripts/field-guide.py
```

[Production history](progress.md) · [Future work](roadmap.md) · [Back to the depot](../README.md)
