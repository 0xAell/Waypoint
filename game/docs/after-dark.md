# After Dark

[Open the lighting study](https://0xaell.github.io/Waypoint/after-dark/) · [HD film](https://github.com/0xAell/Waypoint/releases/download/v0.1.1230/After-Dark.mp4) · [Drive at night](https://0xaell.github.io/Waypoint/#13M/late) · [Ride at dusk](https://0xaell.github.io/Waypoint/#ride/13M/dusk)

Watch the top of the steering wheel. The driver's hands pass into light together, then one falls into the shade of the window post. From the passenger seat you see the same pool of light move across faces and fabric.

## Try it

Drag the line or focus it and use the arrow keys. **Cab lights** holds back the light that falls on the bus from the street fixtures. **Passing lamps** shows the game’s full lighting. Both views keep the street lit. Click a view to study one frame. Press Play to follow the bus. The speed control switches between 60 and 30 displayed frames per second on a 60 Hz screen. The film is silent.

For an in-game visit, choose a departure from the links above. The run card opens with your selected light and weather. Your saved run stays in place until you make a choice. Substitute `13P` or `13L` for `13M` in either route link to change the length of the service.

## Where the light comes from

[The street builder](../src/manhattan/avenue.ts) records the position of each of the 480 lamp heads on the two avenues. On a night run the renderer converts at most four nearby lights into coordinates relative to the coach. [The lighting code](../src/bus/passingLamps.ts) uses those positions for each surface. It checks where a line toward the fixture meets the coach body. The roof shades the centre of the saloon. The spacing of the posts breaks up the light coming through the sides. The broad outside highlights are strongest on a painted panel.

The window test uses an approximate shape for the carriage. Small objects inside do not cast their own moving shadows from these lamps. The effect runs in the existing material passes. Reduced motion brings it down to 32 percent strength, and Economy graphics skips the pass. Full daylight needs no contribution.

Looking back at the coach from the street exposed a different issue. The steel road plates could reflect the headlights strongly enough to fill the bottom of the frame with white. [Road paint and utility covers](../src/core/pigment.ts) now use the same broad headlight response. The road surface keeps its own wet reflections.

## How the two views stay together

Each simulation tick supplies one camera transform. The camera exposes the same scene twice. The second exposure suppresses only the effect on the bus and its occupants. A single video stores the two views above one another. One canvas shows the left and right portions of the same decoded frame. The five chapter photographs work before the first video request.

| View | First frame | Held frame |
| --- | ---: | ---: |
| Fifth Avenue | 0 | 186 |
| At the wheel | 222 | 435 |
| Across the aisle | 486 | 634 |
| Rain at dusk | 690 | 699 |
| Looking back | 972 | 1002 |

## Reproduce the comparison

Use Node 24, a GPU-capable Chromium installation for Playwright, Python 3 and FFmpeg with libx264 and ffprobe. Run from `game/` after `npm ci`. Both capture and tests silence browser audio and speech. The capture directory needs about 2 GB free.

```sh
npm run test:lighting
node scripts/after-dark.mjs --frames
```

Pass the directory printed by the capture script to the next command. A plain `node scripts/after-dark.mjs` saves six framing checks per angle. It takes a full capture to make the film.

```sh
python3 -B scripts/print-after-dark.py captures/after-dark-EXAMPLE
npm run build
node tests/after-dark.mjs chromium
node tests/working-timetable.mjs
node tests/schedule-card.mjs
```

The encoder writes the comparison and stills to `public/after-dark`. The separate `captures/After-Dark.mp4` shows the full lamp pass in HD. The tests check the lamp count, camera transforms, lower-intensity settings, daylight, draw calls, exposure over the road plate, the split on all five photographs and the two older timetable formats.

## Keeping time

Consecutive crowded stops can cost an extra red-light cycle. Local service estimates the pressure once from its boarding list. Above 2.5 boardings per stop it rounds four times the excess to the nearest second, capped at three. This margin shares the existing seven-second limit with extra boarding time. Rain and snow allowances are added separately. The three other service patterns keep their own timings.

In the afternoon 13L example with seed 37074, 75 people board and leave. The old card allowed 22 minutes 6 seconds. The new one allows 23 minutes 2 seconds. The relief driver took 23 minutes 52 seconds on both cards. Punctuality went from 18 to 24 calls out of 24. No clock scaling, signal changes or changes to the late threshold were needed.
