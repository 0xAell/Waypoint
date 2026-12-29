# How a town fits on a bus

[Play](https://0xaell.github.io/Waypoint/) · [Gameplay guide](long-aisle.md#first-ride) · [Road physics](physics.md)

Start on the kerb. The sign says Clocktower Square. The front steps lead past the driver’s ticket printer to eleven numbered rows. Just beyond row eleven, there’s a green scarf on one more seat. The strangest thing the player needs to do is keep walking.

| Five rows in | Past the bend |
| --- | --- |
| ![Seat numbers, carpet runner and handrails](media/aisle.jpg) | ![The canal under Alderwick’s iron roof](media/alderwick.jpg) |

## Two scales, one walk

The road coach is 11.28 metres long. [BusPhysics](../src/bus/physics.ts) uses that footprint for traffic, steering and impacts. [Row plates](../src/bus/rowPlates.ts) builds the same numbered signs for the drivable coach and the much longer walking set. Count the rows from the road and the numbers stop at eleven.

[Boarding](../src/inside/boarding.ts) models the outside step, folding door, driver’s chair and ticket feed. [The opening camera](../src/inside/approach.ts) travels from the pavement to the seats, pauses at the scarf and rounds an S-bend into the market. Each speech cue advances a section of the path. With sound off, caption timing drives that same path. Select **Walk** during boarding to take over on the way down the aisle. The [clearance test](../tests/boarding.mjs) checks the moving doors and the solid surfaces around the passenger’s path. Nell waits until you reach each landmark to tell the rest of the story.

[Layout](../src/inside/layout.ts) defines the shared centre line. From rows one to twelve, the seats are 87 cm apart. The aisle bends 2.58 m sideways as it widens. The rails, counter edges, floor runner, walking bounds and camera all follow that curve. A player can walk back from the station, around the canal and up to the cab in the same scene. If you move the counters, walk the route in both directions and check a sideways look on a narrow display.

## Where the street goes

- **Park in Free drive.** [Curbside](../src/inside/curbside.ts) places a street camera relative to the parked coach, including its heading and slope. It hides the road model for this pass and reuses the view while the player stands still. Pip can go for a long walk. Returning to the cab restores the same drive, damage and position.
- **Ride along on dispatch.** Nell keeps driving while [Lost Property](../src/inside/luggage.ts) runs in town. [StreetView](../src/inside/street.ts) draws a live road inset for the chase. The distance to the stop is the deadline. Returning early gives control back to the player.
- **Run the night shift.** [Transit](../src/story/transit.ts) handles the story road legs. [Game](../src/game.ts) also runs the separate passenger timetable. The two modes share vehicle motion, traffic, roads and damage. A stop on a story drive shouldn’t change a shift record.

## Stories in ordinary objects

| The back of the timetable | Tea for one |
| --- | --- |
| ![A hand-printed harbour scene and note from driver 001](media/letter.jpg) | ![Marmalade beside a steaming teacup and saucer](media/counter.jpg) |

[The scarf](../src/inside/wool.ts) has three homes. It lies on the last seat, hangs from Pip’s bag and finally wraps around Professor Tock. The story stores one state and derives visibility from it. Skipping the opening leaves the seat available for a later visit.

[The working timetable](../src/inside/timetable.ts) draws stop names in road order. A ray from a tap hits the front face and the paper coordinates identify the printed row. The same cue keys power the eleven on-board announcements. On the reverse, the harbour print and the driver’s note follow the current chapter and the most recent ending.

[The Night Reader](../src/inside/reader.ts) connects a library card, a suitcase and a tea counter. The [illustrations](../src/inside/printshop.ts) are drawn on both faces of a turning page. The closed book travels with Pip until it is stamped back in. A final saucer starts Marmalade’s walk. On a return visit he’s already asleep beside the teapot.

## Writing an errand

1. Find the resident in [the cast](../src/story/route.ts). The first nine indices form three groups of three. The final index belongs to the last driver. Saves use these numbers, so preserve their meaning or migrate the data.
2. Update the greeting, memory, hints and reward in [the dialogue](../src/story/lines.ts). A spoken cue includes the caption, offset and duration in seconds. Check the recording and captions together. [Reels](../src/story/reels.ts) keeps up to four dialogue reels in its decode cache. The file edition reads the same MP3s from the HTML.
3. Put the physical or logical rules in [machines](../src/story/machines.ts) and the controls in [Workshop](../src/story/workshop.ts). Use the [table](../src/workroom/tray.ts) to place 3D instruments under their focusable controls. Cover tapping, keyboard navigation, retry and leaving halfway through. A hearing cue should have a visible counterpart.
4. Test both ways of encountering the resident. A player can meet them on the first visit or come back after the last drive. Replaying an errand must preserve rewards. Replaying a drive should keep the better score.
5. Add the solution to [the full playthrough](../tests/story.mjs). The test starts with an empty journal, earns each reward through game actions and reloads the page after the endings.

## Progress and photographs

`Passage` in [route.ts](../src/story/route.ts) keeps progression under `waypoint-story-v2`. Each district opens its departure after two gifts. There are six ordered ways to choose two residents from three, so the three districts give 216 shortest orders. [The route test](../tests/destinations.mjs) walks those orders and checks that deferred favours are still available. All ten gifts unlock the extra ending.

[Save migration](../src/story/storage.ts) checks the current slots first. If they are absent, it checks for a valid earlier journal and copies progress and photographs on the same origin. Older keys stay in place.

Dave's [album](../src/story/album.ts) is separate under `waypoint-photos-v2`. It takes three photos from the game. The [offscreen camera](../src/core/negative.ts) develops 960 × 600 prints. Performance mode uses 640 × 400 crops from the current frame. A retake replaces the saved set only when all three new photos are complete. The real camera is never requested. Device storage can be disabled, so keep the current trip playable in memory.

[The Alderwick production notes](progress.md) cover the character performances, workbenches, capture tools and remaining platform work.

## Before publishing

- Run `npm test`. This covers physics, schedules, story paths, voice timing, interactions and every ending.
- Run `npm run test:portable`. It builds the production site and checks the local file with network access disabled.
- Keep [the quiet test hook](../tests/quiet.mjs) and Chromium's `--mute-audio` flag on automated runs. Offline waveform tests can still check the sound.
- Serve the contents of `dist/` together. The trailer is in `watch/` and stays off the game's initial load. The standalone game is `offline/Waypoint.html`.
