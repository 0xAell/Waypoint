import { mark } from '../album/symbols';
import './onboard.css';

type SymbolName = Parameters<typeof mark>[0];
const tab = (name:string,icon:SymbolName,title:string,detail:string) =>
  `<button data-board="${name}" type="button">${mark(icon)}<span><strong>${title}</strong><small>${detail}</small></span></button>`;
const item = (name:string,icon:SymbolName,title:string) =>
  `<button data-board="${name}" type="button">${mark(icon)}<span>${title}</span></button>`;

// A printed foldout on the rack. The cutaway is intentionally independent of
// the current camera, so the guide works from either end of the vehicle.
const cutaway=`<svg viewBox="0 0 760 138" preserveAspectRatio="xMidYMax meet" aria-hidden="true" class="ob-print">
  <defs>
    <g id="ob-tyre">
      <circle r="19" fill="#262428" stroke="#412d21"/>
      <circle r="13" fill="#b48c55" stroke="#e7b875" stroke-width="2"/>
      <circle r="10" fill="#293034" stroke="#56382b"/>
      <circle r="7.6" stroke="#fbe2ab" stroke-width="2" stroke-dasharray="2.2 4" fill="none"/>
      <circle r="4.6" fill="#cc995b"/>
    </g>
    <g id="ob-glass" stroke-width="1.4" stroke="#c79b64">
      <rect x="0" y="0" width="34" height="31" rx="3" fill="#18282a"/>
      <path d="M2 10h30v17q0 2-2 2H4q-2 0-2-2Z" fill="#f6d599" stroke="none"/>
      <path d="M2 3h29v5H2Z" fill="#ebbc7b" stroke="none"/>
      <path d="M7 11 2 19v7l11-15ZM16 11 4 29h2l12-18ZM26 11 14 29h6l12-18Z" stroke="none" fill="#ffeec5"/>
    </g>
    <g id="ob-door" stroke="#916540">
      <path d="M0 62V0h42v62Z" fill="#2b2e2f" stroke-width="1.6"/>
      <path d="M20.8 0v61M2 58h38" stroke="#daa765"/>
      <g fill="#ffd799"><rect x="3" y="3" width="15" height="26" rx="2"/><rect x="24" y="3" width="15" height="26" rx="2"/></g>
      <path d="M5 33h12v20H5ZM25 33h12v20H25Z" fill="#254343"/>
    </g>
    <path id="ob-lantern" d="M0 -7 1 -1 5 0 1 1 0 7 -1 1 -5 0 -1 -1Z"/>
    <path id="ob-home" d="M0 0v-31l12-14 12 14V0H0ZM5-25h4v7H5ZM14-25h4v7h-4ZM6-10h4v6H6Z" fill-rule="evenodd"/>
  </defs>
  <path d="M10 130h738M27 134h573" stroke="currentColor" opacity=".5"/>
  <ellipse cx="303" cy="129" rx="282" ry="3" fill="currentColor" opacity=".24"/>
  <g fill="#bd8c50" opacity=".48">
    <path d="M9 108V67h6V41h7v-7h7v-6h2v6h6v12h4v62ZM208 45V14h8V7h7V1h3v6h7v17h9V12h16v33ZM404 43V17h9v-4h7v6h10v22ZM384 45V23h12v21Z"/>
    <path d="M564 109v-26h11V70h5v-8h4v8h4v43h-18Z"/>
    <use href="#ob-home" x="642" y="129"/><use href="#ob-home" x="715" y="129"/>
  </g>
  <g fill="#375650">
    <path fill-rule="evenodd" d="M582 129V84h10l4-22 3 22h9v45h-8v-12q-5-8-9 0v12ZM586 95h4v7h-4Zm12 0h4v7h-4Zm14 34V72l13-36 13 36v57h-9v-15h-8v15Zm10-51h5v9h-5Zm0 16h5v8h-5Z"/>
    <use href="#ob-home" x="664" y="129"/><use href="#ob-home" x="690" y="129"/>
    <path d="M658 85V60l13-31 12 31v29Zm9-11h6V64h-6Z" fill-rule="evenodd"/>
    <path d="M675 122v-27l23-21 23 21v28Z"/>
  </g>
  <path d="M619 81l-3 2V69l9-38 11 37-2 4-10-28Z M655 63l15-44 16 44-15-31Z" fill="#954735"/>
  <g fill="#a96d37">
    <use href="#ob-lantern" x="60" y="16"/><use href="#ob-lantern" x="184" y="19"/>
    <use href="#ob-lantern" x="347" y="9"/><use href="#ob-lantern" x="456" y="13"/>
    <use href="#ob-lantern" x="545" y="15"/><use href="#ob-lantern" x="637" y="12"/>
    <use href="#ob-lantern" x="702" y="61"/><use href="#ob-lantern" x="738" y="15"/>
    <path d="M579 7a16 16 0 1 0 21 20q-23 7-21-20Z"/>
  </g>
  <g stroke="#493023" stroke-linejoin="round">
    <path d="M62 28Q40 28 38 43L30 91v19l10 4 77 1h430q12-2 12-12l-1-57q-3-17-23-17Z" fill="#203938" stroke-width="2"/>
    <path d="M52 32q12-9 33-9h424q21 0 35 9ZM106 23l3-3h45l5 3Zm160 0 11-5h67l10 5Z" fill="#395452"/>
    <path d="M37 44q104-7 194-5h325l2 40H31Z" fill="#b28149"/>
    <path d="M37 45q49-5 202-4h318l.5 36H31Z" fill="#2e2c2a"/>
    <path d="M41 48h29v25q0 2-2 2H37Z" fill="#f9d69c" stroke="#deb36e" stroke-width="2"/>
    <path d="M39 74 56 48h10L48 74Z" stroke="none" fill="#fff0c1"/>
    <path d="M52 44V33h55v8Z" fill="#102120" stroke="#d6aa67"/>
    <path d="M33 81h525v14H30Z" fill="#ecd49f"/><path d="M32 90h526v4H31Z" fill="#984636" stroke="none"/>
    <path d="M32 105h210m8 0h306" stroke="#d0a467"/>
    ${[127,167,207,247,287,383,423,463,503].map(x=>`<use href="#ob-glass" x="${x}" y="44"/>`).join('')}
    <use href="#ob-door" x="77" y="46"/><use href="#ob-door" x="333" y="43"/>
    <path d="M29 96h12v5H28ZM28 109h49v5H28ZM538 108h25v5h-25Z" fill="#fdd58e"/>
    <path d="M126 113a23 23 0 0 1 46 0m267 0a23 23 0 0 1 46 0" fill="#201d1a" stroke="#e2b771" stroke-width="2"/>
    <use href="#ob-tyre" x="149" y="110"/><use href="#ob-tyre" x="462" y="110"/>
    <path d="M559 77q8 5 13 0v22q-6 5-13 1M571 94h6v3h-6" fill="none"/>
  </g>
  <g fill="#ffdf97" text-anchor="middle" font-family="Georgia,serif" font-weight="bold">
    <text x="80" y="41" font-size="8">LINE 13</text>
    <text x="235" y="104" letter-spacing="2" font-size="9">WAYPOINT</text>
  </g>
</svg>`;

export class OnBoard {
  private readonly fold = document.createElement('dialog');
  private readonly pick:(key:string)=>void;
  constructor(pick:(key:string)=>void) {
    this.pick=pick;
    const d=this.fold;
    d.className='ob-guide';
    d.setAttribute('aria-labelledby','ob-title');
    d.innerHTML=`<article>
      <header><b>13</b><h2 id="ob-title">On board</h2>
        <span>Passenger guide</span><button type="button" data-board="close" data-leave aria-label="Close guide" autofocus>${mark('close')}</button>
      </header>
      <div class="ob-paper">
        ${cutaway}
        <div class="ob-line">
          ${tab('wheel','wheel','Drive','Take the wheel')}
          ${tab('switch','seat','Window seat','Let Mr. March drive')}
          ${tab('radio','jukebox','Jukebox','At the back of the bus')}
          ${tab('rear','doors','Clock Market','Explore past row 12')}
          ${tab('arcade','stars','Lantern Arcade','Walk without end')}
        </div>
        <div class="ob-pocket">
          ${item('timetable','clock','Timetable')}
          ${item('songs','route','Trip planner')}
          ${item('passport','book','Passport')}
          ${item('keys','gamepad','Controls')}
          ${item('options','adjust','Settings')}
        </div>
      </div>
      <footer>
        <small>Leave this ride</small>
        ${item('city','ticket','City shifts')}
        ${item('story','lamp','Story')}
        ${item('depot','map','All services')}
      </footer>
    </article>`;
    d.addEventListener('click',e=>{
      const key=(e.target as Element).closest<HTMLElement>('[data-board]')?.dataset.board;
      if (e.target!==d && !key)return;
      d.close();
      if(key && key!=='close')this.pick(key);
    });
    d.addEventListener('keydown',e=>e.stopPropagation());
    document.body.append(d);
  }
  get open(){ return this.fold.open }
  show(seat:boolean,driver:boolean) {
    this.fold.querySelector('[aria-current]')?.removeAttribute('aria-current');
    if(seat||driver)this.fold.querySelector(seat?'[data-board=switch]':'[data-board=wheel]')!.setAttribute('aria-current','location');
    this.fold.showModal();
  }
  close(){if(this.open)this.fold.close()}
}
