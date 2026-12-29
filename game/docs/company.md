# On the way home

Six regulars have something to tell each other. The driver can hear the stories without getting up, selecting dialogue or finishing an errand. A conversation has four turns. Give it a few blocks of quiet afterwards. If the driver gets up and Mr. March takes the wheel, look down the aisle. Everyone has an opinion, even the people who keep it to themselves.

## Finding the cast

| Passenger | What to watch for |
| --- | --- |
| Vera, a Lower East Side tailor | A plum coat, scissors brooch and spectacles. She peers over the rims and checks the fall of Leon’s trouser leg from across the aisle. |
| Leon, a Harlem apartment porter | The key ring and green uniform. He carries a little drawing of dance steps. His shoes play both halves of the lesson. |
| June, a museum guard | A gold hair clip and a spiral sketchbook. Watch her pencil circle the dryer and point out her mother in the drawing. |
| Kit, who collects sounds for a map of New York | Copper curls and headphones. The recorder comes up for the squeak in the window. |
| Inez, a Bronx baker | A patterned headscarf, hoops and a bag of rolls. She has a few questions about Frank’s rooftop tenant. |
| Frank, who does building maintenance in Queens | A wrench on his cap, pencils in his pocket and basil seeds. Of course he’s found a saucer for the pigeon. |

Another 108 neighbors take turns on the route. Even on a full 13L duty, every ticket has its own face, name and reaction to Mr. March. Get up a second time and watch for signs of recognition. A salute can turn into a wave. Sid looks at his watch, gives the conductor a nod and gets on with his ride.

Watch the curb when the bus comes into view. Some riders wave, others get their transfers ready. On a winter shift a gust makes shoulders rise into scarves. The line follows the front door as you pull up and closes the gap one person at a time. A passenger using a walking stick needs space at the front door in both directions. The handle follows the same hand from the pavement to the seat and back. The tip travels with the opposite shoe.

Between conversations, look for a reader holding a page with one finger or someone checking a wristwatch against the duty clock. Two people with an unobstructed view across a row might compare the time, share a photograph, turn to follow a passing roofline or raise their coffees to each other. These moments are silent and occasional. A stop announcement can play while the two finish comparing notes.

If a calf swims up the aisle, watch Kit press a finger to one headphone. June turns the sketchbook sideways and finds an inch of paper beside the dryers. She looks up midway through the drawing, then adds the flipper, the eye and the spray. The little whale stays on the page for the rest of her ride.

On the longer visits to another time or place, listen again about half a minute after the first person speaks. Someone else might remember an old storefront or wish a loved one could see the view. Give the neighbors a little over a minute and they’ll start picking up their own stories again.

## Rehearsing a shot

Use a fresh development browser profile. In the development build, `waypoint.city.start(0, 0, seed)` starts a Museum Mile duty. These opening pairs are stable with or without a visitor on the preceding duty. Board at dispatch and let both regulars sit. In a manual test, advance the simulation by calling `waypoint.run(seconds)` and render with `waypoint.draw()`.

| Seed | Opening pair | Scenes in story order | Suggested close-up |
| --- | --- | --- | --- |
| 13 | Vera and Leon | `shoes`, `coats`, `turn`, `hem`, `kitchen` | `turn2` for the diagram and `turn3` for Vera’s finger |
| 1 | June and Kit | `squeak`, `dryer`, `drawing`, `knock`, `pin` | `drawing2` as June turns the book and points |
| 4 | Inez and Frank | `seed`, `nest`, `bowl`, `name`, `sandwich` | `name2` and the pause after the pigeon gets a name |

In the development console after boarding on seed 1, this example pauses halfway through June’s answer.

```js
const company = waypoint.city.duty.coach.company
if (company.playScene('drawing')) {
  waypoint.run(20, () => {
    const line = company.line
    return line?.key === 'drawing2' && line.elapsed >= line.duration * 0.51
  })
  waypoint.draw()
}
```

The rehearsal call returns false if either rider is absent, if the pair sit too far apart or if the coach is quiet. It replaces the current exchange on success. A public address can still hold the next line, and an alighting rider ends the scene. During a regular drive, leave the dispatch stop and let the voices find their own pauses.

For the drawing in the margin, start a fresh `waypoint.city.start(0, 0, 1, undefined, false, 'whales')` and let March drive from dispatch. With normal motion enabled, look at Kit around `waypoint.city.duty.voyage.age` 11 and over June’s shoulder around 20. The sketch is part of the live performance and starts over with the rest of the cast on a checkpoint reload.

## The front of the bus

Silas March has eighteen lines. Stand up with **B** to hear him acknowledge Evelyn. Ask for the next stop with **Q**. He keeps the air up when you step outside. Try riding with him along the park wall in winter. Some of his memories come out only on a particular stretch or when a signal holds the bus.

[The call sheet](../src/manhattan/voices.ts) also contains twenty-four recorded announcements. A call follows the stop and direction on the current run, so a limited trip skips the correct poles. The last announcement is specific to the terminal. A speech scheduler keeps March, the passengers and the address system from talking over each other.

Both reels use the passenger mixer. March has a physical location while the address uses a filtered center channel. The two reels occupy their own pair of cache slots. They ship in the offline edition. Lip motion follows the voice envelope even if the speakers are muted and stops in reduced motion mode.

Run `node tests/operators.mjs` for the route table and speech timing. Run `node tests/crew.mjs` for all 42 cues, stereo placement, the pause and mute controls and the handoff to the first passenger. The browser test renders into memory with speaker output disconnected.

## Keeping a passenger together

- `Saloon` owns each ticket, body, journey and place. `Company.person(ticket)` binds the identity to the booking order, even for two identical clothing seeds. Rebuilding the same manifest and seat list restores the same people. A checkpoint settles their poses immediately and starts the conversation clock afresh.
- Each of the 114 people has a distinct gesture and glance for the first handover and a second combination for subsequent handovers. The two performances live in `handover` and `again`. The descriptions are acting notes. They never appear on the screen.
- While the coach is stopped, the next queue is built one rider at a time, off scene. The next call places them on the pavement in manifest order. Missed calls and resumed duties can fit any remaining riders on the spot. The [later bookings](../src/company/longRun.ts) preserve the activity of the first group in each slot while adding new people.
- `company.access` is an existing booking, when an eligible one is available. A bridge extends the approach and exit paths at the front. `Footsteps` supplies the moving floor height under both shoes and the ferrule.
- The `paid` flag in the schedule determines the card or transfer shown at the doorway. A matching phone or transfer can serve directly. June clips hers to the sketchbook. The driver sees the fare as the existing register callback counts the booking.
- The street sees everyday clothing. A visiting guest shares the booked seat and uses a separate performance inside the saloon. A reserved guest never takes a regular’s spoken part.
- Set `company.context` before the coach step. The eye, focus and water measurements use cabin space in metres. Water starts at the deck. A nearby driver on the street can be seen through a window. Inside a building, `quiet` ends the exchange. `blocked` holds the start of a line while allowing the current sentence to finish.
- `company.responses` records each seated person’s action, gesture and elapsed time. An impending exit has a door target. A brief `overheard` cue belongs to at most one nearby listener. A silent `moment` has two participants, each with the other’s ID. It gives way to a handover, the start of a scene, alighting or the driver stepping between them. `near(x, z)` and `greet(x, z)` use the driver’s facing direction when the two seats across the aisle are equally close.

## Recording and movement

[The script](../src/company/script.ts) holds 186 original takes, 31 per voice. Each key identifies one uninterrupted take. Record only the text. The direction describes the thought behind it. Keep the voice, key, wording and recording together when revising a take. [The acting notes](../src/company/scenes.ts) use fractions of a take for both sides of each exchange, including silent listening.

`company.line` holds one active utterance or null. Use its serial to distinguish consecutive plays of a take. The position follows the animated mouth in cabin space. Supply durations in seconds and optional arrays of regularly spaced energy samples from zero to one, both indexed by take key. Lip shapes are estimated from the English spelling and retimed against the recorded energy. An unrecorded take uses a text clock. Both paths can run without sound.

`line.soft` marks a quiet follow-up on a long excursion. The first observation has to play before another rider gets this cue. Door work, a busy PA, a recent braking jolt or another conversation can delay or prevent the second remark. `tests/company-landscape.mjs` checks the spacing, the choice of speaker and the return to ordinary conversations.

## Checks

`npm run typecheck` checks the project. The CPU probes run with Node. Start with `tests/company-script.mjs`, `tests/company-cast.mjs`, `tests/company-events.mjs`, `tests/company-pace.mjs`, `tests/company-voice.mjs`, `tests/company-acting.mjs` and `tests/company-neighbors.mjs`. Recording-aware probes use the local timing table when available.

The movement probes include `tests/company-step.mjs` for real stepwell crossings, `tests/company-fares.mjs` for fingers and media, `tests/company-space.mjs` for the aisle and windows, and `tests/company-crowd.mjs` for adjacent sleeves. `tests/company-moments.mjs` checks both sides of the silent exchanges. `tests/company-sketch.mjs` follows the pencil and the whale. `tests/company-platform.mjs` exercises different stop positions, and `tests/company-dispatch.mjs` checks when a future booking first appears. Set `COMPANY_WINTER=1` to check the winter clothing in the platform, fare, curb, crowd, footwell, space, sketch and silent exchange probes. These sample poses and visible contact points. They cannot prove clearance for every possible interruption.

The muted Chromium probes `tests/company.mjs` and `tests/company-board.mjs` exercise a full checkpoint and seven live loading sequences, including a 75-passenger 13L duty on seed 37074. Run them one at a time on a machine with WebGL.
