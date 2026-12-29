# One more stop

[Watch the 88-second film](https://0xaell.github.io/Waypoint/film/) · [Take the nine stops in order](https://0xaell.github.io/Waypoint/#ride/68.87.23.12.103.39.84.107.119) · [Drive the avenue](https://0xaell.github.io/Waypoint/#13M/local) · [Lantern Marsh in 4K](https://0xaell.github.io/Waypoint/film/poster.jpg)

[![Pip waits at Central Station outside the Line 13 bus](../public/preview.jpg)](https://0xaell.github.io/Waypoint/#aisle)

Nell has a small job for Pip. A passenger has left a scarf in row twelve. It takes her a moment to remember that her bus has eleven rows.

The film opens with that pause. At thirteen seconds Evelyn takes the wheel on Fifth Avenue. Follow the warm rectangle of each window through the cut. First it belongs to the station, then a bus, then a train passing overhead. By the time the conductor raises his watch, every window in the street is keeping time with him.

## The seven cuts you can board

On the [cinema page](https://0xaell.github.io/Waypoint/film/), the chapter names play the film. The small arrows beside them go into the game. These are the same routes the driver can pick at the desk.

| Time | Stop | Where to look |
| --- | --- | --- |
| 0:00 | [Row twelve](https://0xaell.github.io/Waypoint/#aisle) | The ticket press, then the gap at the back of the saloon. |
| 0:13 | [Fifth Avenue](https://0xaell.github.io/Waypoint/#13M/local) | A brake gauge settles before the driver pulls out. |
| 0:28 | [The relief driver](https://0xaell.github.io/Waypoint/#ride/13M/local) | The driver’s seat changes hands. March still has to stop at the lights. |
| 0:40 | [A seat by the window](https://0xaell.github.io/Waypoint/#ride/68) | Read the television, then turn to see the train outside. |
| 0:55 | [Two clocks](https://0xaell.github.io/Waypoint/#songs/68) | Compare the station dial with Ivo’s watch. |
| 1:03 | [Beyond the station](https://0xaell.github.io/Waypoint/#ride/68.87.23.12.103.39.84.107.119) | Look for the flying ice, a ribbon on a spinning record and a red paper aeroplane. |
| 1:18 | [One more stop](https://0xaell.github.io/Waypoint/#ride/119) | The seeds carry the last lights out over the marsh. |

## Light inside, weather outside

| [Fifth Avenue at dusk](https://0xaell.github.io/Waypoint/#13P/local) | [The end of the aisle](https://0xaell.github.io/Waypoint/#aisle) |
| --- | --- |
| ![A wet street beyond a dark timber dashboard](media/manhattan-dusk.jpg) | ![The roof rails draw a line down the passenger aisle](media/aisle.jpg) |

**The cab.** Let the driver see the road first. The [instrument faces](../src/bus/dials.ts) have the highest local contrast on the dash. Dark leather keeps the moving hands distinct from the timber behind them. The [wheel and grips](../src/bus/grips.ts) have to read at night, on a wet bend and in a low sun.

**The station.** The [hand-drawn wordmark](../src/waypoint/lettering.ts) carries the title. The smaller type, borders and shadows take their colours from an old ticket. The three starting colours in [the depot](../src/waypoint/brand.css) are `#1b1119` ink, `#fcefd8` paper and `#f6d295` gold. Keep gold for the route, the fare and the way forward.

**The street.** The [final colour transform](../src/core/printStock.ts) keeps whites neutral near the top of the range. Under a streetlight, brass should catch a little warmth before a printed route number starts to turn yellow. The mobile and cinematic renderers use the same transform. The [follow camera](../src/borough/follow.ts) guides its rear view along the kerb line instead of dodging one lamp at a time. Drag to take over the view.

| [Amber Junction](https://0xaell.github.io/Waypoint/#ride/68) | [Lantern Marsh](https://0xaell.github.io/Waypoint/#ride/119) |
| --- | --- |
| ![A railway runs over the junction](../public/Views/068.webp) | ![A luminous seed head stands above the marsh](../public/Views/119.webp) |

## A check before printing

From `game/` with dependencies and Playwright Chromium installed, `npm run test:trailer` checks all four cinema pages. On a browser with H.264 support, the test seeks before starting from the beginning, checks the English cue about the scarf, tries the seven connections and plays through the last frame in silence. On a browser without a decoder the game links still work.

To make a matching new set of stills, run `node scripts/shoot.mjs stills`, `node scripts/shoot.mjs details` and `node scripts/manhattan.mjs`. Give the three printed capture directories to [stills.mjs](../scripts/waypoint/stills.mjs) in that order. Inspect the first frame in landscape, portrait and tablet sizes before filing it. The bus and Pip need to stay clear of the title.
