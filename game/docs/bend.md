# The bend in the aisle

[Play Waypoint](https://0xaell.github.io/Waypoint/) · [Watch the 48-second walk](https://0xaell.github.io/Waypoint/one-walk.mp4) · [Controls](waypoint.md)

Turn around at the lending desk. You can still see the windows of the bus between the books and the tea tins. Keep walking in the other direction and those windows disappear behind the counter. The bend is what lets the coach grow.

[![The last few seats give way to a curved counter and the lending desk.](media/lending-desk.jpg)](https://0xaell.github.io/Waypoint/one-walk.mp4)

## Carry the coach around the corner

The [aisle from the original market](../src/inside/layout.ts) shifts sideways by 2.58 metres. The [new passage](../src/arcade/bend.ts) follows that line for just over seven metres. The handrail, the edge of the counter and the player's shoulders follow the same curve. The recess for the jukebox leaves the middle of the runner clear.

Farther along, [each bay](../src/arcade/course.ts) measures twelve metres along the runner. The inside rail travels a little less and the outside rail a little more. Floor boards and railings bend with the path. A bench, bookcase or framed print stays rigid, rotated to the tangent where it stands. Walking, sitting and looking back all use that same frame of reference.

| The first view of the street of lamps | Looking back at the bus entrance |
| --- | --- |
| ![The dark blue sky and warm lamps beyond the tea counter.](media/lantern-arcade.jpg) | ![Clock over the return to Line 13.](media/clock.jpg) |

At the lending desk, take a book off the shelf. Each volume carries a letter home. Beyond the clock, the [telescope](../src/arcade/observe.ts) looks over the rooftops. The [mail train](../src/arcade/mail.ts) crosses the viaduct below it.

[![The observatory terrace under the stars.](media/midwinter-lookout.jpg)](midwinter.md)

## Hold the view steady

The street moves relative to the bus. The corridor moves with the bus. Both are drawn from the same eye, at the same scale and field of view. The tricky view is sideways, with your feet between the last seats and the record machine.

Near that point the old rectangular boundary could have two corners behind the camera. The resulting projection cut away much of the view. [FloorJoin](../src/arcade/through.ts) tests each sightline against the end of the coach and writes depth only where that sightline crosses it. [Camera effects](../src/core/photography.ts) ease across the join. You can stop on the line, look up, turn around or walk backwards.

The [shader queue](../src/core/linkQueue.ts) spreads work across frames. The join prepares the objects visible from the aisle without asking the renderer to warm every material in the street.

The [join test](../tests/waypoint-join.mjs) compares frames on both sides of the last row at portrait and landscape sizes. The [passage test](../tests/waypoint-passage.mjs) records camera displacement, angle and lens changes while walking and handing the wheel to March. It catches single-frame jumps that a screenshot misses.

## Let the objects do the talking

| At the last row | At the front |
| --- | --- |
| ![A record, selection keys, two levers and a bank of paper song titles.](media/cabinet.jpg) | ![Controls beside the wheel, the road visible beyond.](media/driver-panel.jpg) |

- **One machine.** The illuminated keys and turning title pages take cues from [Seeburg remote selectors](https://www.seeburghistory.jukeboxhistory.info/remote_selectors.html) and the [3W1 title rack](https://www.jukebox-world.de/Forum/Archiv/Seeburg/Seeburg3W1.htm). The [physical panel](../src/album/stereo/panel.ts) and [large-print controls](../src/album/stereo/mechanism.ts) operate the same player. Try **A** then **3**, or turn a page and touch a title.
- **Small discoveries.** [Counter drawers](../src/arcade/drawers.ts) have travel limits, damped motion and handles that move with them. [Benches](../src/arcade/rest.ts) let you settle beside a print. The [clock](../src/arcade/station.ts) marks the short way back.
- **At the curb.** [Buttons on the bus](../src/album/saloon/fittings.ts) request a stop and operate the doors. [Street duty](../src/manhattan/duty.ts) checks the position of the coach before admitting a curb stop. The [walk down the steps](../src/manhattan/foot.ts) keeps your view continuous. The [street under your feet](../src/album/worlds/platform.ts) stays put if a record ends while you are outside.

| At the lending desk | At Night Teas |
| --- | --- |
| ![A card index slides out on the inside of the curve.](media/lending-files.jpg) | ![Tins laid out inside the green counter.](media/night-tea.jpg) |

## Reproduce the walk

Run these from the [game folder](../README.md) after installing dependencies and Playwright Chromium.

```sh
npm run test:walk
npm run test:ride -- --all
node scripts/waypoint/one-walk.mjs ../../walk-proof --proof
```

The [capture script](../scripts/waypoint/one-walk.mjs) runs the game with a fixed passenger seed and timed inputs. The proof writes 960 × 540 frames at 5 frames per second. Omit `--proof` for the 1920 × 1080 sequence at 60 frames per second (2,856 frames in 47.6 seconds). The [film](https://0xaell.github.io/Waypoint/one-walk.mp4) is a silent, uninterrupted capture. Stepping the game clock makes the shots repeatable, so the clip cannot measure real-time performance.
