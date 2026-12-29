import { icon } from '../ui/glyphs';
import type { Album } from './album';
import { title } from './atlas';
import { request } from './buttons';
import { districtCut, stampBlock } from './etching';
import type { Roll } from './film';
import { endings, type Passage } from './route';
import { seal } from './seals';
import './restart.css';

export function restartSlip(p: Passage, prints: Roll, album: Album) {
  const images = prints.snapshot().filter(Boolean).length + album.prints.filter(Boolean).length;
  const art = p.stage === 3 ? seal(9) : districtCut(p.stage);
  const chapter = p.last ? endings[p.last].name : title(p.stage);
  return `<article class="return-slip" role="region" aria-labelledby="confirm-heading">
    ${stampBlock()}
    <div class="duplicate">
      <div>${art}</div>
      <div>
        <small>Current journey</small>
        <h3>${chapter}</h3>
        <p>${p.served.size}/10 gifts　${p.notes.size}/9 tickets　${images} ${images === 1 ? 'photo' : 'photos'}</p>
      </div>
    </div>
    <h2 id="confirm-heading">Start the story again?</h2>
    <p>Start at Central Station. Your three save slots, best shifts and settings stay as they are.</p>
    <p>This journey and your photos will go into <b>Before restart</b> in Saved games. Each restart replaces that copy.</p>
    <p class="recovery-note" role="status">Export a file first if your browser blocks storage.</p>
    <div class="choices">
      ${request('locker', icon('case') + ' Saved games', 'store')}
      ${request('erase', 'Start again', 'replace')}
      ${request('tab:3', 'Keep playing', 'primary')}
    </div>
  </article>`;
}
