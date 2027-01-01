# Waypoint · Production log

[Play](https://0xaell.github.io/Waypoint/) · [Current release](https://github.com/0xAell/Waypoint/releases/latest) · [Walkthrough](https://0xaell.github.io/Waypoint/one-walk.mp4) · [Roadmap](roadmap.md)

## 0.1.1239 · The walk back

Switch windows at the lending desk and the driver’s break card carries a picture from the current ride. The little brass code matches the jukebox. Between records, the card shows the bus in Manhattan. Choose **Walk to the cab** and follow the same path through the coach, with the same record playing. **Resume** returns to the spot where you paused.

[Passenger guide](waypoint.md#follow-the-runner) · [Release files](https://github.com/0xAell/Waypoint/releases/tag/v0.1.1239) · [Return test](../tests/waypoint-interval.mjs)

## 0.1.1238 · Calendar Road

[Play the winter shift](https://0xaell.github.io/Waypoint/) · [Film and production notes](midwinter.md) · [Release files](https://github.com/0xAell/Waypoint/releases/tag/v0.1.1238)

- **In the last row**, a record drops, a pickup swings over it and the raised keys operate the same 89 records as the large-print selector. Follow the woven runner past the tea counter, take a book off a shelf or stop at the telescope. The [bend](bend.md) keeps the street in view behind you.
- **At the wheel**, Evelyn reaches for the door control. Check the convex mirror for movement and the lower display for a clear step. Pass the work to March, take a seat and turn the pocket guide over for three transfer tickets.
- **In the snow**, pull the window cord to get off. The driver waits. Follow the path to two skaters, walk into the Night Office and change the date on the street. There’s a reply waiting on the coach.
- **Behind the camera**, [the one-take walk](../scripts/waypoint/one-walk.mjs) records the player camera. A separate [winter cut](../scripts/waypoint/calendar-camera.mjs) follows the first record with 39 shots. Both sets of frames also supply the silent README previews.

## 0.1.1237 · The bend in the aisle

The last row opens onto a winding lending desk. Look back mid-turn and you can see the passengers through the opening. The same first-person view follows the runner out under the lanterns, back to the driver’s desk and down the steps to the pavement.

- Try the record machine’s keys or turn the paper titles. Open the tea drawers, take a seat or follow the clock back to the bus.
- The dashboard carries the door control, the relief call and the choice of city or tour. Red buttons on the posts request a stop. Press **Q** to step off at the next safe opportunity.
- The music continues on the pavement. If the song ends, the street and the waiting bus stay where you left them.
- The [design note](bend.md) covers the rebuilt join, movement tests and 49-second one-take film. The [passenger guide](waypoint.md) covers touch, mouse and keys.

## 0.1.1232–1236 · Songs between stops

One Play gesture starts the ride. All 89 recordings travel with the offline edition. The listening view covers devices without WebGL 2. A single record machine at the rear replaced separate song pickers, and the last row opened into Lantern Arcade. [Drive the route](https://0xaell.github.io/Waypoint/#13M) or [read about the shift](through-service.md).

## 0.1.1231 · Travel papers

- The route planner, liner notes and passport display names and captions as plain text. The offline player checks the format and size of each embedded photograph before displaying it.
- The passport now points to the right suggested trip when you open it with a new stamp. Rider tooltips follow keyboard and controller changes without showing formatting.
- Timetable lettering uses explicit font sizes. Regression checks cover print decoding, trip selection, remapped controls, multiline captions and individual cash totals.

## 0.1.1230 · After Dark

[Compare the lighting](https://0xaell.github.io/Waypoint/after-dark/) · [Drive](https://0xaell.github.io/Waypoint/#13M/late) · [Take a seat](https://0xaell.github.io/Waypoint/#ride/13M/late) · [Notes and tests](after-dark.md)

- The lampposts along Fifth and Madison light the vehicle, the fabric and the people riding inside. Window posts shade the interior as the coach moves. Reduced motion softens the effect. Economy graphics turns it off.
- Utility covers and steel plates now share the road’s headlight response. A low tracking camera can cross a temporary steel plate without a white flash.
- A busy local run can budget up to three extra seconds per leg for a missed light. The time goes on the card at sign-on. The limit for boarding time, the allowance for weather and the scoring rules stay the same. Returning drivers keep their existing card.
- On the historic cross street, the renderer prepares the facades’ shadow program during the approach.

## 0.1.1229 · Waypoint

[Play](https://0xaell.github.io/Waypoint/) · [Choose a trip](https://0xaell.github.io/Waypoint/#trips) · [Driver and passenger guide](waypoint.md)

The number on the bus is 13. Its timetable now connects Evelyn’s driving shift and Pip’s story to a third journey. In Songs Between Stops, a passenger boards with a small object that belongs to the world outside. Try the breakfast run and watch the lid of Lev’s matchbox.

The field passport reads the existing records from all three parts of the game. Its twelve stamps point back to playable scenes. A visit to a song world, a lost letter on the 13M and an errand for the Horseman all live in the same book.

[One More Stop](cinematography.md) brings the three journeys together. Its seven chapter links let you play the moment you are watching. The new cab uses walnut trim, stitched leather, hand-set dials and worn brass. Wet pavement picks up the lights above it. At a tight corner the camera follows the kerb and releases its guide as you pan.

The chapters below record the work that led here. They describe what was tested in each version. Links now point to the corresponding source or film in Waypoint.

## Through Service

[Practise with the steering wheel](https://0xaell.github.io/Waypoint/#wheel) in Curb school. Two quarter turns let you check the glove contacts, regrip and return to centre before you drive. The switch panel leaves room for passenger speech and the pedals on a phone.

[![The operator’s position on Fifth Avenue](media/through/dash.jpg)](https://0xaell.github.io/Waypoint/cab/)

**The same shift follows you out of the seat.** Drive the route, hand it to Silas March or ride by the window. The same fares, stop requests, clock and passengers continue. March secures the coach and waits if you step off. The [operator’s handbook](operator.md) covers the cold start, air test, service controls, wheel and pedals, and the [street guide](borough.md) covers the walk back.

- The steering column drives both sets of arms. Grip changes, horn travel, switch throws, pedals, mirror setup, passenger loads and separate air circuits can be checked in the vehicle.
- The district opens at ground level. Explore shops and public interiors, meet the [regular riders](company.md) and follow a loose thread in the last row.
- Choose an ordinary shift or a particular event. The five [alternate settings](elsewhere.md) share a route and timetable. The high water ride changes how the vehicle moves.
- [Watch the 88-second film](https://0xaell.github.io/Waypoint/through/) or [study a turn at half speed](https://0xaell.github.io/Waypoint/cab/). The release includes a standalone game and a 12-page print guide.

[Manhattan Duty downloads](https://github.com/0xAell/Waypoint/releases/tag/v0.1.1229) · [Original survey](manhattan.md)

## Manhattan Duty

[![Late service on Fifth Avenue](media/manhattan-late.jpg)](https://0xaell.github.io/Waypoint/#13L)

**The driver’s job comes first.** The front door now opens onto dispatch. Evelyn has three fictional services on the same New York streets. Choose a route, take a short optional vehicle check, load passengers, keep time, and compare the running sheet with the previous trip. The keys, timing, check procedure and scoring live in the [operator’s handbook](driver.md).

| Development pass | Work to review |
| --- | --- |
| Geography and handling | [Three circuits on survey data](../src/manhattan/line.ts) · [signals, crossings, automatic transmission and air supply](../src/manhattan/driveline.ts) |
| Hidden passengers | [Ordinary riders, occasional invitations and the 1936 mystery](../src/manhattan/incident.ts) · [a checkpoint with seat continuity](../src/manhattan/filing.ts) |
| View from the wheel | [Storefronts, trees and night windows](../src/manhattan/architecture.ts) · [pre-trip inspection](../src/manhattan/check.ts) · [working dials](../src/manhattan/panel.ts) |
| Driving feedback | [Comfortable stops and a CSV for every run](../src/manhattan/docket.ts) · [shoulder checks, brake priority and sign-on clock](../src/manhattan/operator.ts) |

**What happens when you leave the seat?** A parked driver can follow Pip down the aisle, visit the workshops and return to the same duty. The city and passenger clock pause. The original story, night roster, unstructured drives and bridge tests remain available directly from the depot. Random encounters now point to some of those activities. Expanding that pool without forcing frequent interruptions is an explicit [backlog item](roadmap.md).

### The Long Aisle in this edition

The [full guide](long-aisle.md) preserves the original tour. Manhattan Duty also expands the miniature railway, late newspaper desk, folding prints, postcard counter, passenger ledger, journal recordings, mail flights and a conductor’s round with 13 calls. Night service has a duty book and a printable passenger diagram. All three story endings remain playable.

| Morning paper | Parcel railway | A place for tea |
| --- | --- | --- |
| [![Finch at the newspaper desk](media/finch.jpg)](media/finch.jpg) | [![The miniature tram in the harbour](media/tram.jpg)](media/tram.jpg) | [![The tea counter aboard the coach](media/kettle.jpg)](media/kettle.jpg) |

The standalone file is approximately 32.48 MB. It embeds 24 audio reels. The sound test indexes 252 recorded cues. Additional stop calls use a local English voice where available. Three Clock Market readings are recorded. Six other tickets retain their illustrations, text and paper effects. Nell’s accent varies across recording sessions. Speaker output was disconnected for automated checks, so cue boundaries, decoding and timing have stronger coverage than final listening quality.

The minified JavaScript is about 3.02 MB, roughly 1.14 MB gzipped. Vite warns about its size. The single-script build supports the offline file. The first visit to the interior assembles a large scene and may hitch, especially under CPU load. A dedicated cold scene measurement in [lost-property.mjs](../tests/lost-property.mjs) separates this transition from ordinary paper interactions. Keep watching that latency.

### Capture Manhattan

Generate [gameplay stills](../scripts/manhattan.mjs) and a reproducible camera pass in a muted browser. Run these from the repository root after `npm ci` and `npx playwright install chromium`. The video step needs FFmpeg and ffprobe.

```sh
node scripts/manhattan.mjs
node scripts/manhattan.mjs --frames
# Substitute the second command's output directory below.
node scripts/loops.mjs captures/avenues-XXXXXX
node scripts/avenue-film.mjs captures/avenues-XXXXXX
node scripts/guide-art.mjs
```

The second command drives the seeded coach and captures eight angles at 30 fps. An exterior tripod and clean camera views are for filming. The [silent preview](https://github.com/0xAell/Waypoint/releases/download/v0.1.1229/manhattan-duty.mp4) selects 723 frames, 24.1 seconds at 1280 × 720, with optional location captions. The [README loop](media/manhattan.webp) uses 162 frames at 768 × 432. The game itself has an engine, effects, announcements and a separate master mute. The [story film](https://0xaell.github.io/Waypoint/watch/) is a distinct 102.3-second production with a transcript, subtitles and six chapter markers.

### Print the field guide

[Printable field guide · 8 pages](https://github.com/0xAell/Waypoint/releases/download/v0.1.1229/manhattan-duty-field-guide.pdf). Run `node scripts/guide-art.mjs` for the map and first roster, then `node scripts/running-cards.mjs` to extract the actual simulation times. With ReportLab 4.4.10 and pypdf 7.4.2 in a Python environment on macOS with Georgia and Courier New installed, run `python3 scripts/field-guide.py --manhattan`. It checks each stop and time, page count, bookmarks and links in `captures/guide/manhattan-duty-field-guide.pdf`. Review the eight pages at print scale before publishing a new edition.

### What is still open

Manhattan Duty targeted browsers and offline play. The [next work](roadmap.md) includes a deterministic input recorder, lift and ramp operations, passenger interactions, traffic and collision refinements, a higher-detail city survey, more restrained encounters, handheld profiling, hardware testing and native store packages. No Steam release or real transit training claim is attached to this build.

---

# Earlier production log · The Long Aisle

## Alderwick production notes

[Play](https://0xaell.github.io/Waypoint/) · [Watch the current story film](https://0xaell.github.io/Waypoint/watch/) · [Download the offline build](https://github.com/0xAell/Waypoint/releases/download/v0.1.1231/Waypoint.zip) · [Story guide](long-aisle.md)

[![Pip on a suitcase beside Line 13 at Central Station](media/central-station.jpg)](https://0xaell.github.io/Waypoint/watch/)

**Playable in the browser and as a single offline file.** This build covers the complete story, the scheduled night shift and both Free drive courses. Steam packaging and hardware qualification remain open.

### A lighter pass over the canal

A second camera was drawing most of Clock Market again for its reflection, even when Pip stood still. The [canal renderer](../src/inside/tide.ts) now holds that view for at most 42 ms while the ripples and wakes continue to move. A camera move, turn or change in lens projection forces an immediate refresh. When the game reduces resolution under sustained load, the water switches to the cheaper projection of the lights and shop windows.

The [camera check](../tests/aisle.mjs) counts 20 secondary views across 60 stationary frames, down from 60. It also checks that a pan, resize and return from the lower-cost mode all refresh the water. Frame times still vary with the graphics hardware and system load. If the harbour stutters on your machine, try **Journal → Options → Economy graphics**.

#### First view of the quay

We measured the first view after boarding in headless Chromium on an Apple M5 using WebGL 2 and Metal. With the camera still, we advanced the simulation in 60 steps of 1/60 second and sampled `renderer.info.render` after each draw.

| Frames in the sample | Mean draw calls | Mean triangles submitted |
| --- | ---: | ---: |
| 20 with a fresh reflection | 673 | 2,480,478 |
| 40 reusing the view | 362 | 1,500,188 |
| All 60 | 466 | 1,826,951 |

On the next 12 frames we moved the camera each step. All 12 refreshed the reflection. These counts describe the rendering work for this view. They cannot predict a player’s frame rate, especially while walking. The next performance test should follow the same route on physical devices and time the first minute after resuming a save.

### The first thirty seconds

The old camera crossed the ticket printer on the way aboard. Moving the camera alone would have hidden the obstruction from just one angle. The [printer and paper shelf](../src/inside/fare.ts) now sit beside the driver. The [approach](../src/inside/approach.ts) takes two steps, glances at the ticket and turns into the aisle. The [test](../tests/boarding.mjs) measures the distance to the actual surfaces, including the moving door, throughout this turn.

| At the front step | At the divider | Beyond row eleven |
| --- | --- | --- |
| ![Front steps from the pavement](media/central.jpg) | ![Hand collecting a printed ticket](media/ticket.jpg) | ![Clock embroidery on the green scarf](media/scarf.jpg) |

The road vehicle keeps its 11.28 m footprint. The seats outside tell the same story as the first eleven rows inside. Past the scarf, the floor, ceiling, counters and handrails follow the same bend. Walking back takes you past the same furniture in reverse. [How the two spaces fit together](alderwick.md).

### People who live here

| Tock, after a favour | Kappa’s crew | A gift from Wick |
| --- | --- | --- |
| ![Tock wearing the returned scarf](media/tock-scarf.jpg) | ![The three ducklings reunited](media/ducklings.jpg) | ![A pocket star open on its mount](media/keepsake.jpg) |

- **Ten neighbours.** Each has a fitted character model, a way of carrying their tools and a performance tied to the line being spoken. The [voice bake](../scripts/voices.mjs) measures the recorded speech. [Mouth shapes](../src/passengers/diction.ts) and [gestures](../src/passengers/gestures.ts) follow the same clock when sound is off.
- **An object to keep.** Watch how the neighbour holds out a [gift](../src/inside/giving.ts). Open the [keepsake drawer](../src/story/pockets.ts) and turn it over. There are ten to collect. The scarf itself moves from the seat to Pip’s bag and then to the professor.
- **Small performances.** [Marmalade](../src/inside/tabby.ts) climbs out of a fitted suitcase to take tea. [Port, Starboard and Bite](../src/inside/brood.ts) follow in the order you find them. On a hard turn the [Horseman](../src/passengers/tumble.ts) can lose his head down the aisle.

### A harbour with a night shift

| Clock Market | The parcel line | The station |
| --- | --- | --- |
| ![Pip at the Clock Market crossing](media/market.jpg) | ![A porter bringing a case to the hoist](media/porters.jpg) | ![Pip facing the first driver at the station entrance](media/stepping-down.jpg) |

Follow Button along the west bank or Lint on the east. The [porters](../src/inside/porters.ts) take cases between loading bays. The hoists clear the tops of the loaded trolleys, and a turntable lets each crew reverse without swinging out into the pavement. Lamps and scenery move out of the camera’s way as Pip rounds the quay. On the road, the same journey passes furnished shop windows, a freighter, forest paths and houses at daybreak.

### Eight working tables and two field trips

| Tock’s rhythm keys | Reed’s pipework | The sorting tray |
| --- | --- | --- |
| ![Three brass and timber striking keys](media/workbench.jpg) | ![Water tank, pipework and a bakery oven](media/baker.jpg) | ![A tilted board with drains and a pumpkin](media/sorting.jpg) |

Each [workbench](../src/workroom/) has a camera aligned to its clickable controls. Time the three clock hands one by one. Mirrors steer a beam, the kitchen belt carries ingredients, the oven fills as the water connects and the pumpkin responds to the tilt of the tray. The visual beats on Tock’s keys let you play with the sound off. The [rules](../src/story/machines.ts) are separate from the [controls](../src/story/workshop.ts).

| Dave’s prints | On the post run | At the receiving end |
| --- | --- | --- |
| ![Three photos saved in the journal](media/album.jpg) | ![Pip and Marigold clearing a flag pair](media/marigold.jpg) | ![A letter arriving at Orchard School](media/delivery.jpg) |

The other two errands happen in town. Bring three ducklings home and photograph three whales. Dave’s album saves the actual view you framed. Delivering the post takes you up to three sky routes, each with its own weather, landmarks and recipient. Track a letter from [Pip’s harness](../src/air/tack.ts) to the [unloading crane](../src/air/hoist.ts).

### What the automated checks measure

These are test results for this revision in a controlled simulation and headless Chromium. They describe the tested paths and layouts. Frame rate and comfort still need assessment on physical devices.

| Area | Observed in this build | How to repeat |
| --- | --- | --- |
| Boarding | 39.3 cm minimum distance from the centre path to the nearest fixture, 59.1°/s peak turn | [Boarding](../tests/boarding.mjs) |
| Passenger movement | All 33 seats checked, with six routes to the front door and 27 to the middle door | [Coach](../tests/coach.mjs) |
| Driving | 433 two-body contacts, 1,000 schedules, five complete shifts and a keyboard run serving all 11 stops | [Physics](../tests/physics.mjs) · [Night shift](../tests/play.mjs) |
| Walking and story | 240 walking paths, 216 shortest errand orders and all six duckling pickup orders | [Routes](../tests/destinations.mjs) · [Fleet](../tests/fleet.mjs) |
| Story and sky | All ten errands, nine suitcase rescues, 39 flag pairs, three replies, all three endings and a photo album reload | [Full playthrough](../tests/story.mjs) |
| Speech and close-ups | 186 voice cues checked, 107 facial performances, 549 conversation frames at nine sizes | [Audio](../tests/sound.mjs) · [Portraits](../tests/conversation.mjs) |
| Objects and input | 180 keepsake layouts, eight tables across 32 layouts, touch, keyboard, focus and drag | [Gifts](../tests/pockets.mjs) · [Tables](../tests/instruments.mjs) |
| Offline | HTTP disabled, story opened, first meeting saved, mute setting and journal restored after reload | [Standalone file](../tests/portable.mjs) |

From a clean checkout, use Node 24 and run the following. The browser tests disconnect speaker output.

```sh
npm ci
npx playwright install chromium
npm test
npm run test:portable
```

The file edition is built from the same assets as the website. The early Alderwick build was **23.32 MB** as a single HTML file. The production JavaScript is **1.84 MB** minified, about **657 kB** gzip. This exceeds Vite’s size warning threshold. The [offline packer](../scripts/portable.mjs) expects a single script, so retain a one-file target if the web build is split. Video loads separately from the game.

### Recreate the footage

[The camera script](../scripts/shoot.mjs) runs the actual game on a local server. It uses a clean browser context, scripted story positions and an adjustable camera for the exterior. It hides selected interface elements for the trailer. Each invocation writes to a fresh folder under `captures/`.

```sh
node scripts/shoot.mjs proof
node scripts/shoot.mjs stills
node scripts/shoot.mjs details
node scripts/shoot.mjs frames
```

Start with **proof** for three views per shot. **stills** captures the gallery route with the game interface and separate cover sizes. **frames** is optional and needs over a gigabyte of scratch space. The current camera script records a 29-shot sequence at 30 fps. The cut list records the name, first frame, frame count and start time of each shot. GPU, type rendering and timing can change individual pixels.

The [finished trailer](../public/watch/film.mp4) includes the mixed audio. The 1080p release download includes an embedded subtitle track. The [web captions](../public/watch/en.vtt) are separate. To recut the same timeline, use the full frame folder and the existing mix with FFmpeg from the repository root. The current dedicated editor is [cut.mjs](../scripts/cut.mjs). Replace `FRAME_DIR` with the generated directory.

```sh
ffmpeg -n -framerate 30 -i 'FRAME_DIR/%04d.jpg' -i public/watch/film.mp4 -i public/watch/en.vtt \
  -map 0:v:0 -map 1:a:0 -map 2:s:0 -vf scale=1280:720 -c:v libx264 -crf 17 -pix_fmt yuv420p \
  -c:a copy -c:s mov_text -metadata:s:s:0 language=eng -movflags +faststart captures/review.mp4
```

The [weather atlas](../public/cumulus.png) and [facial curves](../src/passengers/visemes.ts) ship in source control. Regenerate the former with `node scripts/weather.mjs`. For the latter, use `node scripts/voices.mjs --check` with FFmpeg installed. Omit `--check` only to rebuild after editing dialogue.

### Open work before a Steam release

1. **Playtesting.** Watch first-time players board, take control, find the scarf, complete a district and return to the road. Check whether they discover the optional errands without coaching.
2. **Performance.** Record startup time, frame pacing, peak GPU memory and repeated transitions on named low-end and midrange machines. Test touch on real phones and repeat the story in other browsers. Simulated viewports cover layout only.
3. **Controls and access.** Complete full gamepad navigation, remapping and focus recovery. Review contrast, motion reduction and captions with players.
4. **Desktop distribution.** Select the desktop runtime, define durable save locations and migration, build platform packages, review rights and notices and test fresh installs, updates and uninstalls. No Steam build has been submitted.

[Back to the route guide](../README.md) · [Release history](https://github.com/0xAell/Waypoint/releases)
