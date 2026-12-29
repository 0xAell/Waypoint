import { hair } from '../../company/hair';
import { smooth } from '../../core/math';
import { dressFare } from '../../passengers/distance';
import { Figure } from '../../passengers/figure';
import { face } from '../../passengers/portrait';
import { joint } from '../../passengers/sculpt';
import { boots, coat, sleeve } from '../../passengers/tailor';
import { Acting } from './acting';
import { Light } from './light';
import { courier } from './atlas';
import { locksmith } from './banks';
import { reaper } from './braid';
import { brewer } from './brew';
import { welder } from './bridge';
import { brig } from './brig';
import { calendar } from './calendar';
import { camper } from './camp';
import { falconer } from './cloak';
import { skater } from './corner';
import { coffee } from './coffee';
import { keeper } from './cotton';
import { conductor } from './depot';
import { postman } from './ferry';
import { observer } from './iris';
import { junction } from './junction';
import { lantern } from './lantern';
import { matchbox } from './matchbox';
import { jeweller } from './mobile';
import { pilot } from './pilot';
import { keeperOfTwo } from './quay';
import { dancer } from './satin';
import { shoals } from './shoals';
import { dialKeeper } from './slate';
import { projectionist } from './strip';
import { sunKeeper } from './sun';
import { surveyor } from './surveyor';
import { gardener } from './thaw';
import { weaver } from './willow';
import type { Part } from './part';

export const cast = new Map<number, Part>([
  [1, surveyor],
  [5, camper],
  [9, observer],
  [14, keeper],
  [36, skater],
  [39, dancer],
  [43, welder],
  [47, brewer],
  [52, jeweller],
  [63, keeperOfTwo],
  [65, shoals],
  [68, junction],
  [71, reaper],
  [75, sunKeeper],
  [78, gardener],
  [82, locksmith],
  [85, courier],
  [88, coffee],
  [90, projectionist],
  [93, dialKeeper],
  [98, postman],
  [101, brig],
  [105, falconer],
  [107, pilot],
  [109, conductor],
  [114, weaver],
  [117, calendar],
  [119, lantern],
  [120, matchbox],
]);

export function traveler(part: Part) {
  const s = part.style;
  const width = s.breadth * .209;
  const fig = new Figure({
    role: 'local', scale: s.scale, seed: s.seed, shoulder: width - .011, head: [0, .766, -.021],
    hipWidth: s.breadth * .088, hunch: s.hunch,
    dress(b, f) {
      b.on(f.torso, () => {
        const padding = f.extras.padding = joint(f.torso);
        b.accent(padding, (x, y) => smooth(.067, .139, Math.abs(x)) * smooth(.059, .185, y), () => {
          const garment = coat(b, s.wool, s.skin.base, width, width - .026, s.breadth * .163, .112);
          part.garment(b, garment, s);
        });
      });
      f.head.scale.set(...s.head);
      b.on(f.head, () => {
        face(b, f.head, f.portrait, 'local', s.skin);
        hair(b, f, s);
        part.crown?.(b, f, s);
      });
      for (const arm of f.sleeves) {
        arm.index = joint(arm.wrist);
        arm.palmScale = s.breadth;
        const glove = part.glove;
        const grip = glove && (() => glove(b, f, arm, s));
        sleeve(b, arm, { cloth: s.wool, glove: s.skin.base, cuff: s.trim, broad: s.breadth, grip });
        part.cuff?.(b, arm, s);
      }
      part.drape?.(b, f, s);
      boots(b, f, s.trousers, s.leather, s.breadth, true);
      f.extra(b, 'item', f.torso, [0, .22, -.264], (_, item) => part.build(b, f, item));
    },
  });
  fig.root.name = part.name;
  const acting = fig.acting = new Acting(part);
  dressFare(fig.root);
  const light = new Light(fig, part);
  return { fig, acting, light, role: part.name };
}
