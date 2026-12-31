# Calendar Road

[Play Waypoint](https://0xaell.github.io/Waypoint/) · [48 seconds in one take](https://0xaell.github.io/Waypoint/one-walk.mp4) · [Watch the film](https://0xaell.github.io/Waypoint/calendar-road/) · [Passenger guide](waypoint.md)

[![Evelyn’s bus at the curb in the snow with the city waking up behind it.](media/midwinter-home.jpg)](https://0xaell.github.io/Waypoint/)

Marek turns a page in the little office by the road. The red boards outside flip over together. For seven nights, Evelyn tries to catch him doing it.

## Take the long way home

Press **Play**. Leave the driving to March for a few seconds. Follow the gaze of the passenger at the window. When the light fades over the rooftops, pull the stop cord. You can also press **Q**. Wait for the front step to clear.

| A driver on relief | A transfer in your pocket |
| --- | --- |
| ![Silas March at the wheel in his winter greatcoat.](media/midwinter-shift.jpg) | ![The reverse of a passenger transfer with three punchable tickets.](media/midwinter-transfer.jpg) |

**On foot**, tap the door of the Night Office. At the desk, turn one leaf of the calendar and look through the window. Follow the planks down to the rink. Sit on the bench and watch the blades cross. You can take your time. The bus stays with you when the record changes.

| Inside the Night Office | Below the embankment |
| --- | --- |
| ![A red December date, a lamp and a print of the winter railway above the desk.](media/midwinter-mail.jpg) | ![Two skaters lean into a turn as their blades cut through the ice.](media/midwinter-dance.jpg) |

**Going back**, tap the bus to walk over, then the open door to board. **B** hands you the wheel. **Y** takes you back to the record machine. Choose **A2** to hear the opening song again or **A3** to take the next ride through the snow.

<details>
<summary>Where does the last page go?</summary>

The eight pages run from December 24 to 31. Turn to the 31st. When you get back on the coach, look for a postcard clipped beside the driver’s mirror. Read it while the bus is stopped. The [desk calendar](../src/album/worlds/post/almanac.ts), [reply](../src/album/worlds/post/reply.ts) and [card in Evelyn’s hands](../src/bus/postcard.ts) tell the two halves of the story.

</details>

## How the pieces meet

### Keep the view at eye level

The back of the coach shifts sideways around the last counter. The [runner, rails and walking path](../src/arcade/bend.ts) share the curve. The [renderer](../src/arcade/through.ts) keeps a single viewpoint and checks depth along each sightline. Stand with one foot on either side of the last row, look along the rail, then walk backwards. The [crossing test](../tests/waypoint-join.mjs) and [camera test](../tests/waypoint-passage.mjs) cover this turn. [More on the shape of the aisle](bend.md).

| At arm’s length | At the far end of the coach |
| --- | --- |
| ![The jukebox with its two handles, selector keys and turntable.](media/cabinet.jpg) | ![A brass telescope with a whale crossing the sky above the arcade.](media/midwinter-lookout.jpg) |

The [record deck](../src/album/stereo/deck.ts) lets a finger travel around the spindle. The [changer](../src/album/stereo/changer.ts) lifts the pickup and replaces the disc. Out on the terrace the [telescope](../src/arcade/observe.ts) uses the same look controls, with a smaller angle of view. Use the wheel or pinch to bring the skyline closer.

### Give a stop some weight

A passenger can pull a cord anywhere along the windows. [March](../src/manhattan/reliefDriver.ts) needs room to slow down, align the step and let the last rider through. At the wheel, watch the [passenger mirror](../src/manhattan/visor.ts) and the [door indication](../src/manhattan/run-box.ts). When you operate the doors, Evelyn [reaches for the switch](../src/bus/controlReach.ts).

On foot, the [walk planner](../src/borough/stroll.ts) follows the kerb, avoids obstacles and chooses an approach to the door. [Sightlines](../src/core/occluders.ts) keep the coach from stealing a tap through the wall. The [return route](../src/borough/homebound.ts) ends at the step. Boarding is your choice.

### Leave marks on the ice

The [two skaters](../src/album/worlds/winter/partners.ts) lean into a shared turn. The [rink](../src/album/worlds/winter/rink.ts) takes the positions of their feet and [draws short cuts](../src/album/worlds/winter/cuts.ts) that fade behind them. [Checks for footwork and hand contact](../tests/waypoint-glide.mjs).

Above the pond the [fireworks](../src/album/worlds/winter/sparks.ts) follow the record clock. Each burst sends out a sound wave at 336 metres per second. The game compares its radius with the listener’s previous and current positions, so a moving coach hears the report as the wave passes it. Seeking skips old reports. Reduced motion turns off the display.

## Making the film

[**Watch in the browser**](https://0xaell.github.io/Waypoint/calendar-road/) · [Download 1080p](https://github.com/0xAell/Waypoint/releases/download/v0.1.1238/Waypoint-Calendar-Road.mp4) · 2m 18s · 60 fps · selectable English subtitles

The cut follows *In the Last Days of December* by билборды. Its 39 shots use the game’s street, cast and animation, with cameras placed for the film. The [silent walk](https://0xaell.github.io/Waypoint/one-walk.mp4) is a separate 47.6-second take that shows the player’s view going out and back. Both captures step the game clock one frame at a time. They show the intended movement at 60 fps. Live performance depends on the device.

The [shot list](../scripts/waypoint/calendar-camera.mjs) sets the cuts. The [camera rig](../scripts/waypoint/calendar-reel.mjs) prints frames and a log of the record clock. The [print script](../scripts/waypoint/calendar-print.mjs) checks the clock and image sequence, then adds the local recording with the same opening trim as the game and a selectable track of 32 English cues.

To make a local print, start in `game/` with the [build prerequisites](../README.md), Playwright Chromium, FFmpeg with libx264 and an authorized local copy of the recording at `public/pressings/117.mp3`. Use empty output directories outside the checkout. Allow room for both sets of full-resolution frames.

```sh
node scripts/waypoint/one-walk.mjs ../../walk
node scripts/waypoint/calendar-reel.mjs ../../calendar ../../walk/frames
node scripts/waypoint/calendar-print.mjs ../../calendar --check
node scripts/waypoint/calendar-print.mjs ../../calendar
node scripts/waypoint/calendar-screen.mjs ../../calendar
```

The film lands at `../../calendar/Waypoint-Calendar-Road.mp4`. The [web print](../scripts/waypoint/calendar-screen.mjs) makes a separate `projection-` folder. It scales the original frames to 720p, copies the audio from the finished master and writes the English text as WebVTT. The [screening room](../public/calendar-road/index.html) waits for a click before requesting the movie. To make the two silent previews for the project pages, run the following on the same frames.

```sh
node scripts/loops.mjs ../../walk --walk
node scripts/loops.mjs ../../calendar --calendar
```

[Recording and caption notes](music.md) · [Credits and rights](../NOTICE.md) · [Production log](progress.md)
