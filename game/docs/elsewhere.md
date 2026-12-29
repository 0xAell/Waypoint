# Five roads beyond the timetable

[Manhattan and the survey](manhattan.md) · [Journey code](../src/elsewhere/landscape.ts) · [Geometric checks](../tests/elsewhere.mjs) · [Browser checks](../tests/elsewhere-ride.mjs)

The first sign is a change of weather. Keep driving at a speed that lets you see the next signal. The stop, passengers, controls and direction of travel stay with you. Once the cloud clears, try the two side windows. What looks like a line on the horizon can be another service keeping its own timetable.

## Things to look for

| Place | From the coach |
| --- | --- |
| Fifth Avenue, 1936 | At the park gates, pigeons scatter from the coach. Watch the diagonal pairs of legs on a trotting carriage horse, then look up past the elevated train for the Meridian mail airship. Across the road the newsstands, galleries, cinemas, apartment parlours and shop windows tell different stories. |
| Canopy District, 2316 | A suspended tram stops above the avenue. See if the lift, platform gates, sliding bridge and passengers meet. Four-fan taxis put down beside the water gardens. Watch the landing skids take the weight and the battery trolley rise to the aircraft. |
| Lake Vesper | Look across the lake from the park side of Fifth. Launches leave wakes among the islands below the cable cars. In the opposite window, paths run through banks of ploughed snow to chalet doors. Check the skis, woodpiles and footprints when you stop. |
| Orison, the red moon | Watch a six-wheel survey rover slow down, brace its arm and drill for a core. Farther along, pressure stations, cycling airlocks, solar fields, freight cranes and a tracking dish work against the red dust. The planet above the arches has rings. |
| Pelagos, the drowned world | Follow the orange ladders down from the boardwalk to the tide line. Ribbonfish leap in pairs. Research boats stop to lower a sampling line beside the turbines. Look up for the broad wings of a migrating school of sail rays. |

These are original fictional views, including the 1936 street. The shops, occupations and transport services in the windows are scenery. The alternate landscapes support a through journey aboard the coach. Street exploration and enterable buildings belong to present-day Manhattan.

## What stays in place

[The route](../src/manhattan/line.ts) supplies the grade, half-widths, cross streets, turning arcs and stop centres. The x axis runs from Fifth towards Madison. Positive z runs downtown. On Fifth the centre line is at x = 0.9 m and the half-width is 7 m. On Madison they are 155.7 m and 8 m. [The road mesh](../src/elsewhere/surface.ts) splits the pavement at every change of grade between East 57th and East 97th. The lane surface follows `elevation(z) + 0.02` and the sidewalk follows `elevation(z) + 0.17`. This keeps the tyre contacts, the stop stripe, the two doors and the boarding edge in agreement.

The long lens can see past both turnarounds. [Terminal halls](../src/elsewhere/terminus.ts) stand beyond the surveyed edge at both ends of each avenue. Look for a station globe, a conservatory, a wind gauge over the snow shed, a refinery exhaust fan or a harbour radar. The apron meets the street at its last measured height. These are sight lines beyond the route. No stop or collision box is added there.

The host keeps control of the bus, relief driver, signals, stops, fares, traffic, grip and flotation. It retires the contacts that belong to local buildings during a visit. [Street fittings](../src/elsewhere/fixtures.ts) reuse the remaining collision boxes from the district. Both half-extents must be at most 0.56 m and the centre must lie 0.18–4.04 m outside the kerb. Glass and masonry belong to the building set. The metal posts at 0.15 m, 0.19 m and 0.34 m correspond to lamps, fire plugs and baskets. Trees have timber contacts at 0.23 m. Some trees give way to low snow poles for an open view across Vesper. A disabled breakable lamp loses its lantern, contact shadow and pools of light together.

## One visit

1. Create a `new Landscape(district)` for each duty. Keep the local neighbourhood beneath `district.scenery` and the active bus, traffic, signal heads and lights outside that group.
2. Immediately after each `district.update`, call `landscape.update(place, blend, bus, roadTime, small, reduced)`. The keys are `past`, `future`, `alpine`, `ember` and `tide`. Use `null` for ordinary service. The journey clock supplies the blend from 0 to 1 and back. A destination can be preparing while `substituted` is false.
3. A [bank of cloud](../src/elsewhere/crosswind.ts) crosses the street. Five samples at different depths allow solid objects to interrupt the cloud. The cab, body and sightline towards a nearby signal have less haze. `visibility` reaches 0 in the thickest air, at blend 0.5. Here `substituted` switches the visible street. These values also work in reverse. At blend 1 the destination has its own sun, ambient light, horizon, fog and shadow direction.
4. Call `landscape.render(renderer, camera, eco)` before the main view, even on approach. It warms new materials and prepares reflections. Skip local park and road reflections while `substituted`. The main scene and mirrors still draw the same objects. Maintain the local forecast throughout the visit so the light on return matches the current hour.
5. `landscape.dispose()` restores the latest local light and original group visibility, detaches the cloud and any completed or partly built landscape, removes context listeners and releases owned GPU resources. Calling `update(null, …)` also ends a visit. A checkpoint can enter directly at full visibility.

The animation clock is the host's road time. Pausing the duty stops the scenery. Reduced motion uses time zero and suppresses particles such as drifting leaves and falling snow. Manhattan's current precipitation carries into both city periods. Lake Vesper has its own snow, Orison its dust and Pelagos its spray.

## Geometry and light

The five streets use procedural Three.js geometry, local canvas drawing, seeded noise fields and WebGL shaders. A useful rule when extending a place is to share a surface calculation with anything touching it.

- The [park](../src/elsewhere/meadow.ts), [alpine relief](../src/elsewhere/relief.ts) and [dunes](../src/elsewhere/wastes.ts) expose the heights of their actual triangles. Carriage wheels, cable stations and [rover suspension](../src/elsewhere/rover.ts) use those heights. Each of the six rover wheels follows the ground under its own axle.
- The [Skyway timetable](../src/elsewhere/timetable.ts) integrates the acceleration and braking curve for 25 trains serving 14 berths. A stop lasts 5.62 seconds. Doorways, lifts, plates and passenger transfers take their cues from that same arrival. [Air taxi pilots](../src/elsewhere/skyports.ts) integrate fan speed over each landing, including the time at rest.
- On Pelagos, [three wave trains](../src/elsewhere/water.ts) supply both shader displacement and a CPU height, slope and rate of rise. [The survey boats](../src/elsewhere/sounding.ts) sample four points on the water and adjust cable length as the stern pitches. Fish, spray and rings use the same time and sea state. A [shallow-water chart](../src/elsewhere/shelf.ts) carries depth and island shade for refraction, foam and caustics. The host manages the separate flood on the roadway and the buoyancy of the bus.
- Near the camera, [scattered light](../src/elsewhere/scattering.ts) samples the directional shadow map at eight distances in each of four intervals. Moving traffic and swaying leaves can break up a shaft. Veils farther down the street give depth beyond the shadow map. The high [cloud deck](../src/elsewhere/clouds.ts) samples the sunward side of each billow to shade its underside. Vesper bakes visibility of the sun over the distant peaks.
- [Reflections](../src/elsewhere/film.ts) use another perspective view of the same scene. `reflect(object)` opts a completed group into layer 27. The lake and sea each use a level plane. The future pools and avenue share a plane tangent to the road near the bus. The wet 1936 street uses the same approach. Ripple displacement, surface roughness and the raised sidewalk modify the lookup. Grazing edges, a second camera, small displays and economy mode use a cheaper sky response. Only designated objects enter the reflection. A very steep grade or a large change of viewpoint can show the approximation.

## Budget and verification

[Site](../src/elsewhere/site.ts) owns one destination. A generator builds it in stages behind the cloud. During approach the renderer uploads one new texture per frame, warms materials against the duty lights, and checks up to two new shader programs per frame for uniform locations. Parallel shader compilation is used where available. A jump into an active event completes any remaining construction synchronously. This can cause a first-use pause on slower devices.

The setback facades on the historic street cast instanced shadows. [Masonry](../src/elsewhere/masonry.ts) registers a depth material with the site so the approach warms that shader before the first visible shadow. [The startup test](../tests/elsewhere-startup.mjs) checks the transition with the full row in view.

[Instance batches](../src/elsewhere/props.ts) restrict detail by distance from the coach. For opaque detailed batches, each camera draws a prefix of the active instances. The remainder can still cast shadows. [Terrain strips](../src/elsewhere/terrain.ts) select a draw range separately for the windscreen, mirrors and water. The reflection target is capped at 760 pixels on its long side. Small displays use shorter draw distances. The full depth-based light pass and reflection render are disabled in economy mode.

Run `npm run typecheck` and `node tests/elsewhere.mjs` after installing dependencies. The geometric test covers 230 route calls across the five places, 920 wheel heights, every turn and the clearances and timing of the moving scenery.

The browser checks need Playwright Chromium with WebGL 2. Each starts its own local Vite server, mutes Chromium and injects the audio guard before navigation. Run the files individually, for example `node tests/elsewhere-ride.mjs`. Run them in sequence when sharing one GPU.

| Files in [tests](../tests) | What they protect |
| --- | --- |
| `elsewhere-ride.mjs`, `elsewhere-crossing.mjs` | Three service and light combinations in every place, coach identity, signal and road visibility through the cloud, opposite camera directions, current forecast on return |
| `elsewhere-startup.mjs`, `elsewhere-light.mjs` | Interrupted construction, shader preparation, lost and restored WebGL context, reflection refresh, moving shadows and clouds |
| `elsewhere-ground.mjs`, `elsewhere-shore.mjs` | Road markings, wet pavement, street hardware, terminal glazing and legible signs, snow, wake, lights, village, forest and cableway |
| `elsewhere-gates.mjs`, `elsewhere-shops.mjs` | Park paths, foliage, carriage motion, vendors, birds, exhibits and parallax through windows |
| `elsewhere-rail.mjs`, `elsewhere-canopy.mjs` | Both railways, passengers, gates and lifts, atriums, planting, aircraft arrivals and servicing |
| `elsewhere-orison.mjs` | Rover contact, drill, dust, airlock cycle, crew, pumps, solar arrays and freight |
| `elsewhere-pelagos.mjs`, `elsewhere-soundings.mjs` | Refraction, fish and their spray, marine growth, ladders, turbine stations, vessel buoyancy and winch alignment |

### A reference frame

The ride check records WebGL draw calls at 988 × 580 with seed 1879. It resets the renderer counters at the start of each sample, prepares the landscape, requests a shadow update and renders the district once from a fixed offset at the first call. Rendered reflections count towards this total. The 13P sample uses the small, reduced-motion and economy settings. The other two use full landscape detail.

| Landscape | 13M daylight | 13P rainy dusk | 13L late service |
| --- | ---: | ---: | ---: |
| Fifth Avenue | 228 | 264 | 235 |
| Canopy District | 333 | 284 | 339 |
| Lake Vesper | 186 | 211 | 192 |
| Orison | 234 | 244 | 240 |
| Pelagos | 161 | 192 | 167 |

These integration samples span 569,240–966,158 triangles. They include the surrounding duty scene. The full service also has camera, mirror, traffic, event and post-processing work outside this check. A moving coach or another district revision will give different counts. For a repeatable comparison, use the same seed, service and camera, then measure frame time separately on the target hardware.
