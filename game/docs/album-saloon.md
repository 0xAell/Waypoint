# Songs Between Stops aboard Line 13

The passenger television belongs to the moving coach. In album mode, seven receivers share one live picture. The smaller reader on the driver's partition uses the same recording clock and a separate layout. Between recordings, both show the current stop. The large sets also carry the actual route and service time.

## A ride by the window

Give March the wheel and choose an available window. The player steps into the aisle, gives boarding passengers room to pass and settles into the selected chair. On a wide screen the usual view keeps a window and the nearest television together. A phone starts closer to the lettering.

| View | What happens |
| --- | --- |
| `auto` | Read the television and occasionally turn toward the passing scenery during a long break. |
| `screen` | Frame the lit glass closely and stay with the text. |
| `window` | Keep looking out until another view is requested. |
| `film` | Let the moving camera alternate between the street, the coach, the guest and a detail they carry. |
| `guest` and `detail` | Turn to a visitor and select **Closer** for their keepsake. |
| `free` | Keep the current direction and return control of the view to the player. |

Turning manually, resetting the view or using the regular camera control cancels automatic turns. Walking or standing releases the chair. The original exit request, front step, return to the bus and wheel controls remain available. Reduced motion skips the guided walk and automatic turns. The player can still choose any view.

## Connecting the service

Import `AlbumSaloon` from `src/album/saloon/index.ts`. Create it only for a duty on which the album is active. The optional second argument is the existing street camera. Passing it preserves the driver's fitted eye, lens and glance at the start of the handoff.

```ts
const saloon = new AlbumSaloon(duty, street.camera);

if (saloon.seat(side, companion)) {
  input.handOff();
  input.onFoot = true;
  this.glance = 0;
  this.read = 0;
  this.view = 3;
}

// Once per simulation tick after duty.foot.step and before preparing the camera.
saloon.update(frame, dt, settings.reduced);
```

- `seat()` prefers a clear pair. Pass `-1` for the left side or `1` for the right. If the requested side is full, the existing wheel or seat remains in use.
- `seat(undefined, companion)` favors a window across the aisle in the same row. Pass an explicit side to sit beside a companion on that side. The other passenger owns their own `Seat.taken` flag. The player only acquires `Seat.visitor`. A reservation lasts from the start of the walk until the player stands.
- `look(where)` returns whether the view was accepted. It can also direct an ordinary passenger already seated with a television ahead. `looking` and `seated` reflect the live view and reservation.
- `screens` contains the centers of the lit surfaces in bus-local metres. `screenFor(seat)` selects the set ahead on that side. For the two single seats ahead of the first receivers it returns the closest set behind, which is useful for an actor's glance. The guided player view declines that position.
- Pass `null` as the frame during the city interval. No recording time accumulates in the saloon. A paused frame retains its current words and an explicit preview is marked silent.
- Use the original wheel action to take over from March. Call `dispose()` on leaving album mode. It releases the installation, its textures and its own seat. A pre-existing passenger seat stays occupied. Replacing the duty also disposes the installation because the next shift reuses the coach.

## Reading the screens

The English cue is active from its start up to its end, in seconds on the recording clock. An explicit line break separates voices. Each voice wraps independently, with linen and amber distinguishing the two parts. The display fits up to four rows. Exceptionally long material advances through pages within its cue, so revisiting the same instant restores the page. Only a header credit can be abbreviated. A caption is always shown in full across its pages.

The progress mark and elapsed time refresh at whole seconds. A new line, view status or page repaints immediately. Changing loudness alone leaves the canvas untouched. Both displays use the game's local fonts. The pale strip below each receiver picks up a little of the destination color. It holds steady on pause and ignores dynamics in reduced motion.

## Repeating the checks

The following scripts use real dispatched buses and neutral test text. Each browser runs headless with its speaker sink disconnected through the through-service test harness.

```sh
npm run typecheck
node tests/album-saloon.mjs
node tests/album-saloon-ride.mjs
node tests/album-saloon-glass.mjs
node tests/album-saloon-places.mjs
node tests/window-seat.mjs
node tests/through.mjs
git diff --check
```

The checks sample the real canvas lettering and cast rays through the game's camera. They cover both sides of the aisle, phones down to 320 pixels wide, alternate seats, priority controls, boarding, a reserved companion cushion, the street, reboarding and teardown during a change of duty. Checking a particular recording's English timing belongs to the player and library integration.
