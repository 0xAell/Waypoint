'use strict';
(() => {
  const movie = document.querySelector('video');
  const play = document.querySelector('.projector');
  const join = document.querySelector('#join');
  const fault = document.querySelector('#fault');
  const cuts = Array.from(document.querySelectorAll('.ticket li'), node => {
    const button=node.querySelector('button');
    const target=node.querySelector('a');
    return {node,button,target,start:Number(button.dataset.frame)/60};
  });
  if(!movie || !movie.canPlayType('video/mp4') || !cuts.length) return;

  let current;
  let pending = null;
  let action = 0;
  function select(time) {
    const index = cuts.reduce((best,cut,i)=>time+0.0001>=cut.start?i:best,0);
    if(index===current)return;
    current=index;
    const active=cuts[index];
    for(const item of cuts){
      item.node.classList.toggle('active',item===active);
      if (item===active)item.button.setAttribute('aria-current','time');
      else item.button.removeAttribute('aria-current');
    }
    join.href=active.target.getAttribute('href');
    join.textContent=active.target.getAttribute('aria-label');
  }
  function seek() {
    if(pending===null || movie.readyState<1)return;
    const goal=pending;
    pending=null;
    movie.currentTime=goal;
    select(goal);
  }
  function native() {
    movie.controls=true;
    play.hidden=true;
  }
  function problem() {
    pending=null;
    native();
    fault.hidden=false;
  }
  async function cue(at){
    const token=++action;
    fault.hidden=true;
    pending=at;
    native();
    select(at);
    const bounds=movie.getBoundingClientRect();
    if(bounds.top<0||bounds.bottom>innerHeight) movie.scrollIntoView({block:'center'});
    movie.focus({preventScroll:true});
    try {
      seek();
      await movie.play();
    } catch {
      if(action===token) problem();
    }
  }
  movie.addEventListener('loadedmetadata',seek);
  movie.addEventListener('error',problem);
  movie.querySelector('source').addEventListener('error',problem);
  movie.addEventListener('playing',()=>{native();fault.hidden=true});
  for(const event of ['timeupdate','seeked','seeking','ended']){
    movie.addEventListener(event,()=>select(pending ?? movie.currentTime));
  }
  play.addEventListener('click',()=>cue(0));
  for (const cut of cuts){
    cut.button.disabled=false;
    cut.button.addEventListener('click',()=>cue(cut.start));
  }
  if (movie.error) {problem();return;}
  movie.controls=false;
  play.hidden=false;
  select(0);
})();
