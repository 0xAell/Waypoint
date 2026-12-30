import './core/continue';
import { takeFirstSong, type FirstSong } from './album/programme';
import { findLibraries } from './core/archive';
import '@fontsource/barlow-condensed/latin-500.css';
import '@fontsource/barlow-condensed/latin-600.css';
import '@fontsource/barlow-condensed/latin-700.css';
import '@fontsource/barlow-condensed/latin-800.css';
import '@fontsource/overpass-mono/latin-600.css';
import './ui/style.css';
import './story/story.css';
import './story/encore.css';
import './story/direction.css';
import './story/conversation.css';
import './tin/tin.css';
import './news/desk.css';
import './millinery/scene.css';
import './story/journal.css';
import './story/counter.css';
import './story/press.css';
import './story/camera.css';
import './story/wildlife.css';
import './story/ledger.css';
import './ui/departure.css';
import './ui/saves.css';
import './ui/controls.css';
import './ui/guide.css';
import './story/rest.css';
import './ui/options.css';
import './manhattan/cab.css';
import { Cab } from './manhattan/cab';
import { Manhattan } from './manhattan/service';
import './manhattan/sightlines.css';
import { Options } from './ui/options';
import { prefs } from './core/preferences';
import { ControlCard } from './ui/controls';
import { SaveOffice } from './ui/saves';
import { PictureRun } from './excursion/picture';
import { keeper } from './story/duty';
import { Journey } from './story/journey';
import { Scenery } from './inside/town';
import { Curbside } from './inside/curbside';
import { StreetView } from './inside/street';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { Photography } from './core/photography';
import { installStock } from './core/printStock';
import { counter, putAway, unroll } from './inside/approach';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { SoundCaptions } from './ui/sounds';
import { Sound } from './core/audio';
import { GraphicsRecovery, offerListening } from './core/recovery';
import { FrameBudget } from './core/budget';
import { Controller } from './core/controller';
import { Input } from './core/input';
import { clamp, lerp, smooth } from './core/math';
import { Game } from './game';
import { Hud } from './ui/hud';
import { guide } from './ui/guide';
import type { Setting } from './core/profile';
import { StampBook } from './waypoint/stampbook';
import { printAt, fillPhoto } from './waypoint/plates';
import { readPassport } from './waypoint/passport';
import { Postmarks } from './waypoint/postmarks';
import './waypoint/brand.css';
import './waypoint/welcome.css';
import { listeningSeat } from './waypoint/listening';
import './waypoint/passport.css';

const boot = async () => {
  prefs.display();
  // Signs are painted to canvas, so the typeface has to be ready first.
  await Promise.allSettled([findLibraries(), ...['500', '600', '700', '800'].map((w) => document.fonts.load(`${w} 40px "Barlow Condensed"`))]);

  const canvas = document.getElementById('view') as HTMLCanvasElement;
  const platform = document.getElementById('platform')! as HTMLElement & {
    boardingContext?: AudioContext;
    firstSong?: FirstSong;
    reserveOpening(): FirstSong | undefined;
  };
  // Some managed devices disable accelerated graphics entirely. Preserve
  // the single Play gesture, the same recording and the same clock there.
  const listening = new URLSearchParams(location.search).has('listen');
  let context: WebGL2RenderingContext | null = null;
  if (!listening) {
    try {
      context = canvas.getContext('webgl2', {
        antialias: false, powerPreference: 'high-performance', alpha: false,
      });
    } catch {
      // Managed browsers can deny a graphics context with a security error.
    }
  }
  if (!context) {
    listeningSeat(platform, listening, message => failed(message, false));
    return;
  }
  const hud = new Hud();
  const audio = new Sound();
  const captions = new SoundCaptions();
  audio.describe = captions.emit;
  const game = new Game(hud, audio);
  const scenery = new Scenery();

  // Give input a turn between districts. A tap can switch the priority
  // mid-build. Leave the other iterator parked until it's useful again.
  const scheduler = (globalThis as { scheduler?: { yield?(): Promise<void> } }).scheduler;
  const nextTurn = () => scheduler?.yield?.() ?? new Promise<void>((resolve) => setTimeout(resolve, 0));
  let lastTurn = 0;
  let reserved = false;
  for (;;) {
    if (performance.now() - lastTurn > 24) {
      await nextTurn();
      lastTurn = performance.now();
    }
    if (platform.dataset.choice === 'wp-play') break;
    if (platform.dataset.choice === 'story-start') {
      if (!reserved && platform.boardingContext) {
        reserved = true;
        audio.boardingContext = platform.boardingContext;
        if (game.profile.settings.voices && !game.profile.settings.muted) audio.reserveSeat();
      }
      if (scenery.ready) break;
      scenery.build();
    } else if (game.prepareStreet()) break;
  }
  if (context.isContextLost()) {
    failed('Graphics were interrupted on the platform. Restart the game to try again.');
    return;
  }
  const renderer = new THREE.WebGLRenderer({ canvas, context, antialias: false });
  renderer.toneMapping = installStock();
  renderer.toneMappingExposure = 1.1;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.info.autoReset = false;

  // Register before any game shortcut handlers, including the one
  // that unpauses a conversation on Escape.
  const recovery = new GraphicsRecovery(canvas, () => lostFocus(), () => restore());
  const cab = new Cab();
  const input = new Input(canvas);

  const effects = !!context.getExtension('EXT_color_buffer_float');
  const options = game.profile.settings;
  const samples = effects && !options.touch ? Math.min(4, renderer.capabilities.maxSamples) : 0;
  const target = new THREE.WebGLRenderTarget(4, 4, {
    depthTexture: effects ? new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) : null,
    type: effects ? THREE.HalfFloatType : THREE.UnsignedByteType,
    samples,
  });
  const composer = new EffectComposer(renderer, target);
  const pass=new RenderPass(game.scene, game.camera);
  composer.addPass(pass);
  const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.23, 0.39, 1.38);
  composer.addPass(bloom);
  const print = new Photography();
  composer.addPass(print);

  const budget = new FrameBudget();
  let redraw = true;
  const performanceMode = () => options.eco || !effects;
  let shadowScene: THREE.Scene | undefined;
  let shadowFrame = 0;
  const shadows = (scene: THREE.Scene, moving = false) => {
    const due = shadowScene !== scene || moving || ++shadowFrame % budget.shadeInterval === 0;
    shadowScene = scene;
    renderer.shadowMap.needsUpdate = renderer.shadowMap.enabled && due;
  };
  let pictureWidth=0,cityHeight=0;
  const buffer = () => {
    const w = Math.max(1, innerWidth);
    const h = Math.max(1, innerHeight);
    const eco = performanceMode();
    const pixels = eco ? 1152000 : options.touch ? 1500000 : 2700000;
    const ratio = Math.min(devicePixelRatio, eco ? 1 : 1.6, Math.sqrt(pixels / (w * h))) * budget.scale;
    renderer.shadowMap.enabled = !eco;
    shadowScene = undefined;
    // Allocate once at the actual integer buffer size. Calling setPixelRatio
    // first would also resize each old target at its previous window size.
    if (pictureWidth) renderer.setDrawingBufferSize(pictureWidth,cityHeight||pictureWidth*.625,1);
    else renderer.setDrawingBufferSize(w,h,ratio);
    if (!eco) {
      const msaa=budget.multisample || pictureWidth ? samples : 0;
      for(const t of [composer.renderTarget1,composer.renderTarget2]){
        if(t.samples!==msaa){ t.dispose(); t.samples=msaa; }
      }
      composer.setSize(canvas.width,canvas.height);
    }
    redraw=true;
  };
  const resize = () => {
    const w = Math.max(1, innerWidth);
    const h = Math.max(1, innerHeight);
    hud.frameOffer();
    buffer();
    game.camera.aspect = w / h;
    journey.world?.resize(w/h,options.reduced,journey.active);
    journey.field?.step(0,input.controls(),options.reduced);
    if(journey.air)journey.air.camera.aspect=w/h;
    game.camera.updateProjectionMatrix();
    redraw = true;
  };
  addEventListener('resize', resize);
  document.addEventListener('fullscreenchange', () => hud.menuIcons(game.profile));
  const journey=new Journey(game,hud,audio,input,key=>toggle(key),canvas,scenery);
  const roadPhoto=new PictureRun(game,input,audio,width=>{
    if(!width){
      pictureWidth=0;
      resize();
      return canvas;
    }
    if(width!==pictureWidth){
      pictureWidth=width;
      buffer();
    }
    render(0);
    return canvas;
  }, () => !recovery.interrupted && !context.isContextLost());
  const office = new SaveOffice({pass:journey.pass, prints:journey.prints, album:journey.album, profile:game.profile}, () => {
    journey.resumeSave();
    redraw = true;
  });
  journey.onRestart = () => office.beginAgain();
  hud.onLocker = () => {
    input.clear();
    office.open();
  };
  const controlCard = new ControlCard(() => {
    input.clear();
    redraw = true;
  });
  hud.onControls = origin => controlCard.open(undefined,origin);
  const road = new StreetView();
  const curbside = new Curbside();
  journey.onDrive=(stage,ride)=>game.dispatch(stage,ride,hits=>journey.arrive(hits,stage),key=>journey.pass.remember('dawn',key));
  resize();

  const applyOptions = () => {
    document.documentElement.classList.toggle('reduced', options.reduced);
    document.documentElement.classList.toggle('touch', options.touch);
    audio.setMuted(options.muted);
    if (audio.radioOn !== options.radio) audio.toggleRadio();
    if ((!options.announce && audio.announce)||(!options.voices&&audio.voices)) audio.hush();
    audio.announce = options.announce;
    audio.enter(audio.inside,options.voices);
    hud.menuIcons(game.profile);
    hud.offerVoice(options.voices && !options.muted);
  };
  applyOptions();

  const toggle = (key: Setting) => {
    options[key] = !options[key];
    if (key === 'eco') {
      budget.reset();
      buffer();
    }
    applyOptions();
    game.profile.save();
    if (game.mode === 'drive') {
      const name = { assist: 'Steering assist', radio: 'Radio', muted: 'Mute' }[key as 'assist' | 'radio' | 'muted'];
      if (name) hud.toast(`${name} ${options[key] ? 'on' : 'off'}`);
    }
  };

  const tuning = new Options(game.profile,toggle,()=>{
    input.clear();
    audio.adjust();
    if(!prefs.access.captions)captions.clear();
    journey.reflectPreferences();
    for(const b of hud.screen.querySelectorAll<HTMLElement>('[data-setting]'))
      b.setAttribute('aria-pressed',String(options[b.dataset.setting as Setting]));
    redraw=true;
  });
  hud.onOptions=origin=>{input.clear();tuning.open(origin)};
  // Some browsers need a pointer or key after a gamepad-only start.
  for (const event of ['keydown', 'pointerdown']) addEventListener(event,()=>audio.wake(),{capture:true});

  const inGuide = () => hud.screen.classList.contains('guide');
  const closeGuide = () => {
    input.clear();
    if (game.mode === 'paused') {
      hud.hideScreen();
      game.mode = 'drive';
      audio.pause(false);
    } else game.showTitle();
    redraw = true;
  };
  const openGuide = (tab?: number,rider?:string) => {
    input.clear();
    if (game.mode === 'drive') {
      game.mode = 'paused';
      audio.pause(true);
    }
    hud.root.querySelector<HTMLElement>('.drive')!.inert = true;
    guide(hud.screen, game, game.mode === 'paused', closeGuide, toggle, hud.onControls, hud.onOptions, tab,rider);
  };

  hud.onWelcome = () => {
    if (game.mode !== 'title' || !game.platform.call(performance.now() / 1000)) return;
    audio.greet();
    redraw = true;
  };
  hud.onGuide = openGuide;
  // Someone may change their mind while the doors are opening. Leave
  // the controls live, and never take them out of another game or menu.
  let stamping: HTMLButtonElement | undefined;
  const returnFare = () => {
    stamping?.removeAttribute('aria-pressed');
    stamping = undefined;
    if (game.mode === 'title') audio.pause(true);
  };
  const board = async (ticket: HTMLButtonElement) => {
    stamping = ticket;
    ticket.setAttribute('aria-pressed', 'true');
    audio.reserveSeat();
    while (!scenery.ready) {
      // A regular task lets input and the other controls run at equal
      // priority, even on browsers that boost scheduler continuations.
      await new Promise<void>((resolve) => setTimeout(resolve, 0));
      if (ticket !== stamping) return;
      if (!ticket.isConnected || game.mode !== 'title' || hud.duties.active || office.active || controlCard.active ||
        tuning.active || recovery.interrupted || document.hidden) {
        returnFare();
        return;
      }
      const start = performance.now();
      do scenery.build(); while (!scenery.ready && performance.now() < start + 24);
    }
    ticket.removeAttribute('aria-pressed');
    stamping = undefined;
    input.clear();
    journey.enter();
  };
  hud.onStory = () => {
    if (stamping) return;
    const ticket = hud.screen.querySelector<HTMLButtonElement>('.story-start');
    if (manual || scenery.ready || !ticket) journey.enter();
    else void board(ticket).catch((error) => {
      console.error(error);
      returnFare();
      failed('The bus could not leave the depot. Restart the game to try again.');
    });
  };
  const city = new Manhattan(cab,game,hud,input,audio,journey,toggle,()=>{redraw=true;});
  city.listenOn(canvas);
  // The negative is read before WebGL presents the frame. Never advance
  // the simulation, include menu layers or ask for a device camera.
  city.photo={view:canvas,eco:performanceMode,capture:()=>{
    if(recovery.interrupted||context.isContextLost())throw Error('Graphics unavailable')
    const w=Math.max(innerWidth,1),h=Math.max(innerHeight,1)
    const px=options.touch||performanceMode()?1480:2000
    const ratio=Math.min(px/Math.max(w,h),Math.sqrt(px*px*.64/(w*h)))
    const plate=document.createElement('canvas')
    try{
       pictureWidth=plate.width=Math.max(1,Math.round(w*ratio))
       cityHeight=plate.height=Math.max(1,Math.round(h*ratio))
       buffer()
       render(0)
       const film=plate.getContext('2d',{alpha:false})
       if(!film||context.isContextLost())throw Error('Graphics unavailable')
       film.drawImage(canvas,0,0)
    }finally{
       pictureWidth=cityHeight=0
       buffer()
       redraw=true
       if(!context.isContextLost())render(0)
    }
    return plate
  }}
  const postmarks = new Postmarks();
  const passport = () => postmarks.collect(readPassport({
    duties: city.log, story: journey.pass, album: city.night.library.log, photos: city.album.frames
  }));
  city.onRecord = passport;
  const travel = (link:string) => {
    if(link === '#aisle') return hud.onStory();
    if(link === '#passport') return hud.onPassport();
    if(link === '#first') return city.link('#ride/82.68.119');
    city.link(link);
  };
  const book = new StampBook(link=>{
    // Reading the stamp book keeps the same bus. Only an explicit
    // departure from a stamp leaves the current free ride.
    if(city.live && city.duty?.circulate)city.act('home');
    travel(link);
  });
  city.hasSheet=()=>book.active||tuning.active||controlCard.active;
  const stamps = () => {
    const place=hud.screen.querySelector<HTMLButtonElement>('.wpt-book');
    if(place)book.badge(passport(),place);
  };
  hud.onDepartureCard = () => {
    redraw = true;
    stamps();
    const seat=hud.screen.querySelector<HTMLElement>('.wpt-seat-art');
    if(seat && matchMedia('(min-aspect-ratio:1101/1000)').matches) fillPhoto(seat,printAt(119));
    void city.album.reload().then(stamps, () => {});
  };
  hud.onPassport = () => {
    if(stamping || journey.active || book.active) return;
    if(city.active && !(city.live && city.duty?.circulate && city.night.active))return;
    input.clear();
    book.open(passport(),hud.screen.querySelector<HTMLButtonElement>('.wpt-book') ?? undefined);
  };
  hud.onPlay = () => {
    if (stamping || book.active || journey.active || city.active || game.mode !== 'title') return;
    input.clear();
    hud.boarding = false;
    const depart = () => {
      city.night.play();
      redraw = true;
    };
    const key = hud.screen.querySelector<HTMLButtonElement>('.wp-play');
    if (key && !manual) {
      if (key.hasAttribute('aria-busy')) return;
      // Keep sound in the trusted click, then paint the punched ticket
      // before the first frame of Manhattan claims the main thread.
      audio.start();
      if (!platform.isConnected) {
        const ticket = platform.reserveOpening();
        if (ticket) takeFirstSong(ticket);
      }
      key.setAttribute('aria-busy','true');
      key.querySelector('span')!.textContent = 'Boarding';
      requestAnimationFrame(() => setTimeout(depart, 0));
    } else depart();
  };
  hud.onWindowSeat = () => {
    if(stamping || book.active || journey.active) return;
    input.clear();
    city.night.firstRide();
  };
  hud.onCity = ()=>{ if (!stamping) city.choose(); };
  input.onDeck = (pad)=> city.live && !!city.night.rail?.remote.sample(pad);
  hud.onNight = ()=>{ if (!stamping) city.night.open(); };
  hud.onAction = input.onAction = (a) => {
    if(book.active)return;
    city.returned();
    if(city.active){city.act(a);return}
    if(a==='radio' && city.page==='inside' && (journey.phase==='walk'||journey.arcade) && !journey.paused){city.night.tune();return}
    if(a==='walk-cab')a='bags';
    if(a==='songs'){if(game.mode==='title'&&!inGuide()&&!journey.active&&!roadPhoto.active)hud.onNight();return}
    if(a==='shutter'||a==='packet'||a==='remind'||a==='exit'||roadPhoto.active)return;
    if (stamping && a === 'pause') return returnFare();
    if(a==='picture'&&!journey.active&&!inGuide()){roadPhoto.open();return;}
    if(a==='bags'&&!inGuide()){journey.luggage();return;}
    if(journey.active)return;
    if (inGuide()) {
      if (a === 'pause') closeGuide();
      return;
    }
    if (game.tour&&(a==='course'||a==='assist')) {
      game.tour.takeWheel();return;
    }
    if (a === 'mute' || a === 'radio' || a === 'assist') {
      toggle(a === 'mute' ? 'muted' : a);
      return;
    }
    if (a === 'enter' && game.mode === 'title') {
      if (hud.boarding) hud.onPlay();
      else queueMicrotask(() => hud.onCity());
    } else if (a === 'doors') game.toggleDoors();
    else if (a === 'lights') game.toggleLights();
    else if (a === 'horn') game.horn();
    else if (a === 'camera') { input.resetLook(); game.nextView(); }
    else if (a === 'reset') game.resetBus();
    else if (a === 'slow') game.toggleSpeed();
    else if (a === 'course') { input.resetLook(); game.changeCourse(); }
    else if (a === 'one' || a === 'enter') game.choose(true);
    else if (a === 'two') game.choose(false);
    else if (a === 'pause' && game.mode === 'drive') openGuide();
  };
  const lostFocus = () => {
    input.clear();
    if(city.active){if(city.live)city.pause();return}
    if(roadPhoto.active){audio.pause(true);return}
    if (hud.duties.active || office.active || controlCard.active || tuning.active) return;
    if(journey.active)journey.pause();
    if (!journey.active&&game.mode === 'drive' && !game.autopilot) openGuide();
    if (game.mode === 'dialog') audio.pause(true);
  };
  const controller = new Controller(game, journey, input, hud, controlCard, lostFocus, roadPhoto);
  addEventListener('blur', lostFocus);
  addEventListener('pagehide', () => city.atCurb());
  addEventListener('focus', () => { if (!recovery.interrupted && (game.mode === 'dialog'||roadPhoto.active)) audio.pause(false); });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) lostFocus();
    else if (!recovery.interrupted && (game.mode === 'dialog'||roadPhoto.active)) audio.pause(false);
  });

  const tick = (dt: number) => {
    if(roadPhoto.active)return;
    if(journey.active?!journey.paused&&(journey.phase==='walk'||journey.arcade||journey.rounding):game.mode==='drive')input.rotate(dt);
    if(journey.active){
      if(city.page==='inside'&&!journey.paused&&!journey.reading)city.step(dt);
      if(!city.night.stereo?.open)journey.update(dt);return;
    }
    city.returned();
    if(city.active){city.step(dt);return}
    const previous = game.mode;
    // Quarter-speed driving keeps input and camera sampling at full rate.
    game.update(game.slowMotion ? dt * .25 : dt, input.controls());
    if (previous !== game.mode) {
      input.clear();
      redraw = true;
    }
    const z = game.bus.z;
    if(game.mode==='drive'&&game.freeDrive&&!game.tour)roadPhoto.sign();
    const active = game.mode === 'drive' || game.mode === 'dialog';
    audio.update(game.bus.v, game.bus.throttle, Math.max(game.bus.slip, game.bus.skid * 2), smooth(-120, -330, z), game.sky.night, active);
  };
  const render = (dt: number) => {
    game.platform.group.visible = game.mode === 'title' && !game.freeCam;
    if (game.platform.group.visible) game.platform.pip.dress(
      journey.pass.wings, journey.pass.postman, journey.pass.pressCard, keeper(journey.pass)
    );
    city.returned();
    if(city.active){
      if(!city.street||!city.duty||city.page==='dispatch'||city.page==='roster'||city.page==='history'||city.page==='archive')return;
      const {district,camera}=city.street;
      const eco=performanceMode();
      pass.scene=district.scene;pass.camera=camera;
      renderer.toneMappingExposure=city.duty.sky===0?1.02:1.11;
      renderer.info.reset();
      // The wet film, lake, chrome, rear-view and main cameras all look
      // at one instant. Prepare every world pose once before drawing any
      // of them. Leave direct renders outside a frame self-updating.
      const scene = district.scene, auto = scene.matrixWorldAutoUpdate;
      scene.matrixWorldAutoUpdate = false;
      try {
        city.prepare(dt,renderer,eco,budget.mirrors);
        const film=city.finder||city.check?undefined:city.night.saloon?.film.optics;
        const zone=city.finder?.frame??film;
        print.frame(camera,zone?.focus,zone?.iris,film?.vignette);
        shadows(scene,Math.abs(city.duty.bus.v)>1);
        if(eco) renderer.render(scene,camera);
        else {bloom.strength=city.view===3?.095:.108;composer.render(dt);}
        city.mirror(renderer);
      } finally {
        district.batches.restore();
        scene.matrixWorldAutoUpdate = auto;
      }
      return;
    }
    if(journey.active){
      const world=journey.world,eco=performanceMode();
      const arcade=journey.arcade;
      if(arcade){
        renderer.info.reset();
        pass.scene=arcade.scene;
        pass.camera=arcade.camera;
        renderer.toneMappingExposure=1.024;
        renderer.shadowMap.needsUpdate=false;
        shadowScene=undefined;
        if(eco)renderer.render(arcade.scene,arcade.camera);
        else {print.frame(arcade.camera,6,0,.41);bloom.strength=.14;composer.render(dt);}
        return;
      }
      const tray=journey.workshop?.tray;
      if(tray){
        tray.frame(canvas.clientWidth,canvas.clientHeight);
        renderer.info.reset();
        pass.scene=tray.scene;
        pass.camera=tray.camera;
        renderer.toneMappingExposure=1.02;
        shadows(tray.scene,true);
        if(eco)renderer.render(tray.scene,tray.camera);
        else {print.frame(tray.camera,7.446,0,.488);bloom.strength=.092;composer.render(dt);}
        return;
      }
      const piece=journey.pocket;
      if(piece){
        piece.frame(canvas.clientWidth,canvas.clientHeight);
        renderer.info.reset();
        pass.scene=piece.scene;
        pass.camera=piece.camera;
        renderer.toneMappingExposure=1.012;
        shadows(piece.scene,true);
        if(eco)renderer.render(piece.scene,piece.camera);
        else {print.frame(piece.camera,4.96,0,.411);bloom.strength=.097;composer.render(dt);}
        return;
      }
      const air=journey.above;
      pass.scene=air?.scene??world.scene;pass.camera=air?.camera??world.camera;
      renderer.info.reset();
      renderer.toneMappingExposure=1.07;
      if(!eco){
        if(air){
          const near=options.reduced ? Number(air.flight.end>=3.83) : smooth(3.312,5.23,air.flight.end);
          const freight=air.hoist.freight.root.position;
          const {x,y,z}=air.camera.position;
          const focus=Math.hypot(x-freight.x,y-freight.y-.325,z-freight.z);
          print.frame(air.camera,focus+.107,3.53*near,.385+.152*near);
        }
        else if(world.view==='aisle' && world.shot<1 && !options.reduced){
          const {x,y,z}=world.camera.position;
          const near=smooth(.216,.504,world.shot)*(1-putAway(world.shot));
          const focus=Math.hypot(x-counter.x,y-counter.y,z-counter.z);
          print.frame(world.camera,lerp(Math.max(.48,focus-.117*near),.412,unroll(world.shot)),.52+1.97*near,.48);
        }else if(world.view==='aside'){
          print.frame(world.camera,world.focusDistance,2.21-.826*world.bus.reader.leaf.near,.46);
        }else if(world.view==='barrow'){
          print.frame(world.camera,world.focusDistance,world.backStep?.lens===2?2.36:1.07,.445);
        }else if(world.view==='launch'){
          print.frame(world.camera,world.focusDistance,2.04,.442);
        }else if(world.view==='flower'){
          print.frame(world.camera,world.focusDistance,2.96,.445);
        }else if(world.view==='moss'||world.view==='gazette'||world.view==='hatbox'){
          print.frame(world.camera,world.focusDistance,2.31,.463);
        }else if(world.view==='visor'){
          print.frame(world.camera,world.focusDistance,3.52,.401);
        }else if(world.view==='postcard'&&world.rig){
          print.frame(world.camera,world.rig.distance,world.rig.selfie?3.1:1.25,.443);
        }else if(world.view==='talk'){
          const group=world.focus===2&&world.pass.served.has(2)&&world.portrait.phrase!=='relic';
          print.frame(world.camera,group?3.22:world.portrait.focus(world.camera),group?1.81:3.48,.536);
        }else if(world.view==='lens' && journey.workshop?.viewfinder?.distance){
          print.frame(world.camera,journey.workshop.viewfinder.distance,4.84,.515);
        }else if(world.view==='seat')print.frame(world.camera,world.focusDistance-.041,2.2,.51);
        else print.frame(world.camera);
      }
      if(air){
        renderer.shadowMap.needsUpdate=false;
        shadowScene=undefined;
        if(eco)renderer.render(air.scene,air.camera);
        else {bloom.strength=.154;composer.render(dt);}
        return;
      }
      shadows(world.scene,world.view==='postcard'||world.view==='lens'||world.view==='outro');
      curbside.render(renderer,game,world,eco);
      if(world.bus.station.visible)world.bus.forecourt.prepare(renderer,world.scene,world.camera,
        options.rain,options.reduced?0:world.elapsed,world.view==='aisle'?world.shot:1,
        !eco&&!options.touch&&!options.reduced);
      // Once the device has missed a sustained frame budget, use the
      // projected lamp and window reflections already used on touch devices.
      const mirror = !eco && !options.touch && budget.mirrors && world.camera.position.z < 9.3;
      world.tide.reflect(renderer, world.scene, world.camera, mirror && world.view !== 'aisle' && world.view !== 'lens');
      world.sightline.narrow();
      try {
        if(eco)renderer.render(world.scene,world.camera);
        else {bloom.strength=world.view==='aisle'?.118:.183;composer.render(dt);}
      } finally {
        world.sightline.restore();
      }
      world.expose(canvas,eco?undefined:renderer);
      journey.workshop?.viewfinder?.develop();
      if(journey.phase==='crew')journey.printCrew(eco?undefined:{renderer,camera:world.camera,scene:world.scene});
      if(journey.field?.cam.fired)journey.field.expose(eco?undefined:{scene:world.scene,camera:world.camera,renderer});
      if(journey.movingView)road.showStreet(renderer,game,journey.movingView);
      return;
    }
    pass.scene=game.scene;pass.camera=game.camera;
    renderer.toneMappingExposure=1.1;
    if (!pictureWidth && !prefs.access.steady && !input.dragging && Math.abs(game.bus.v) > 1) {
      input.lookX *= Math.exp(-1.6 * dt);
      input.lookY *= Math.exp(-1.6 * dt);
    }
    game.updateCamera(dt, { x: input.lookX, y: input.lookY });
    print.frame(game.camera);
    renderer.info.reset();
    const eco = performanceMode();
    const finish = game.model.finish;
    finish.begin(options.rain);
    const view=pictureWidth?'chase':game.view;
    game.pavement.render(renderer, game.scene, game.camera, game.route, game.s,
      options.rain ? .76 : .03, options.reduced ? 0 : game.time,
      !eco && game.mode !== 'dialog' && view !== 'cabin', options.touch||budget.small);
    if (!eco && !options.touch && (view === 'cab' ? budget.mirrors : !budget.small) && game.mode !== 'dialog' && view !== 'cabin') {
      game.pavement.withoutReflection(() => finish.render(renderer, game.scene, game.camera, game.model.body, game.model.root,game.time));
    }
    shadows(game.scene,!!pictureWidth||Math.abs(game.bus.v)>2.5);
    if (eco) renderer.render(game.scene, game.camera);
    else {
      // The fluorescent strips are inches from the cabin camera.
      bloom.strength = view === 'cabin' && (game.mode === 'drive' || game.mode === 'paused') ? .094 : view === 'cab' ? .13 : .23;
      composer.render(dt);
    }
    // Free drive and reverse use the rear camera. On service the mirror
    // sees only passengers and the cabin.
    hud.mirror.classList.toggle('off', !game.mirrorOn);
    if (!roadPhoto.active && game.mirrorOn && hud.mirror.offsetWidth > 0) {
      const r = hud.mirror.getBoundingClientRect();
      const y = innerHeight - r.bottom;
      const fog = game.sky.fog.color;
      renderer.setRenderTarget(null);
      renderer.autoClear = false;
      renderer.setScissorTest(true);
      renderer.setScissor(r.left, y, r.width, r.height);
      renderer.setViewport(r.left, y, r.width, r.height);
      renderer.setClearColor(fog, 1);
      renderer.clear(true, true, false);
      const rear = game.aimMirror();
      if (rear) game.pavement.withoutReflection(() => renderer.render(game.scene, game.mirrorCam));
      else renderer.render(game.scene, game.mirrorCam);
      renderer.setScissorTest(false);
      renderer.setViewport(0, 0, innerWidth, innerHeight);
      renderer.autoClear = true;
    }
  };

  const STEP = 1 / 60;
  let last = performance.now();
  let acc = 0;
  // Deterministic browser tests can advance the fixed-step simulation
  // without a continuous background render loop competing for the GPU.
  let manual = import.meta.env.DEV && new URLSearchParams(location.search).has('manual');
  // Build one piece at a time on the platform, or on a quiet page of
  // the journal if the player has gone straight from the cover to the aisle.
  let queued = false;
  const available = () => !stamping && !hud.duties.active && !manual && !recovery.interrupted && !document.hidden && document.hasFocus() && (
    (game.mode === 'title' && !options.touch && !performanceMode() && !scenery.ready) ||
    (city.live && city.night.active && !scenery.ready && !!city.duty?.relief.operating) ||
    (journey.active && !game.streetReady && (journey.paused || journey.phase === 'book' || journey.phase === 'page'))
  );
  const warm = () => {
    queued = false;
    if (!available()) return;
    if (game.mode === 'title' || city.live) scenery.build();
    else game.prepareStreet();
  };
  let lastMode = game.mode;
  let reading = false;
  const frame = (now: number) => {
    requestAnimationFrame(frame);
    const raw = (now - last) / 1000;
    last = now;
    if (manual || document.hidden || recovery.interrupted) return;
    controller.update(clamp(raw, 0, 0.1));
    if (hud.duties.active || office.active || controlCard.active || tuning.active || roadPhoto.active) return;
    if (!queued && available()) {
      queued=true;
      if (typeof requestIdleCallback==='function') requestIdleCallback(warm,{timeout:128});
      else setTimeout(warm,32);
    }
    // A menu action can change the scene between ticks. A still title screen
    // needs one update to put the bus and the depot back in place.
    if (game.mode !== lastMode) {
      lastMode = game.mode;
      if (game.mode === 'title' && options.reduced) tick(STEP);
      redraw = true;
    }
    if ((journey.active&&journey.paused) || game.mode === 'paused' || game.mode === 'report' || (game.mode === 'title' && options.reduced)) {
      if (redraw) { render(STEP); redraw = false; }
      return;
    }
    // Freeze the harbour behind paper while keeping controller polling,
    // resize, recovery and background preparation alive. Never accrue debt.
    if (journey.active && journey.reading) {
      if (!reading || redraw) {
        journey.update(0);
        render(0);
        redraw = false;
      }
      reading = true;
      return;
    }
    reading = false;
    redraw = true;
    const dt = clamp(raw, 0, 0.1);
    acc += dt;
    while (acc >= STEP) {
      tick(STEP);
      acc -= STEP;
    }
    render(dt);
    if (!stamping && !available() && budget.frame(raw, document.hasFocus())) buffer();
  };

  const restore = () => {
    city.street?.district.wet.forget();
    city.street?.model.finish.forget();
    game.pavement.forget();
    game.model.finish.forget();
    journey.world?.tide.forget();
    curbside.forget();
    buffer();
    render(STEP);
    acc=0;
    last=performance.now();
    input.clear();
    roadPhoto.invalidate();
    if ((game.mode==='dialog'||roadPhoto.active)&&!document.hidden&&document.hasFocus()) audio.pause(false);
    redraw=false;
  };
  const choice = platform.dataset.choice;
  const focused = platform.querySelector(':focus')?.getAttribute('data-choice');
  if (!reserved) audio.boardingContext = platform.boardingContext;
  platform.boardingContext = undefined;
  if (platform.firstSong) takeFirstSong(platform.firstSong);
  platform.firstSong = undefined;
  if (choice !== 'wp-play') platform.remove();
  if (choice === 'wp-play') hud.onPlay();
  else if (choice === 'story-start') hud.onStory();
  else {
    game.showTitle();
    tick(STEP);
    const early = (id: string) => hud.screen.querySelector<HTMLButtonElement>('.' + id);
    if (choice) early(choice)?.click();
    else if (focused) early(focused)?.focus();
    else travel(location.hash);
  }
  if (!manual) {
    // Keep the ticket visible and give the first decode a chance to start
    // before shader compilation. A slow connection must never stall the view.
    if (choice === 'wp-play' && city.night.conductor) {
      await Promise.race([city.night.conductor.ready, new Promise(resolve => setTimeout(resolve, 32))]);
    }
    render(STEP);
  }
  if (choice === 'wp-play') platform.remove();
  last=performance.now();
  requestAnimationFrame(frame);

  if (import.meta.env.DEV) {
    const { makeAutopilot } = await import('./dev/autopilot');
    const { trace } = await import('./dev/trace');
    Object.assign(window, {
      waypoint: {
        game, city, renderer, composer, hud, roadPhoto, makeAutopilot, THREE, journey, input, audio, controller, budget, buffer,
        log: trace(game, hud),
        manual: (on: boolean) => (manual = on),
        // Offline camera on the development server only. A large virtual
        // viewport alone would hit the adaptive street rendering ceiling.
        negative: (width: number, height: number) => {
          if (!manual || !Number.isInteger(width) || !Number.isInteger(height) ||
              width < 320 || width > 4096 || height < 180 || height > 2304 ||
              Math.abs(width * innerHeight - height * innerWidth) > Math.max(width, height))
            throw new Error('Invalid film back');
          pictureWidth = width;
          cityHeight = height;
          buffer();
        },
        /** Advance the simulation without waiting for real time. */
        run: (seconds: number, stop?: () => boolean) => {
          const n = Math.round(seconds * 60);
          for (let i = 0; i < n; i++) {
            tick(STEP);
            if (stop?.()) return i / 60;
          }
          return seconds;
        },
        draw: () => render(STEP),
        /** Contact sheet: run each setup, draw, and tile the results over the page. */
        sheet: (shots: [string, () => void][], cols = 3) => {
          manual = true;
          document.getElementById('sheet')?.remove();
          const cv = document.createElement('canvas');
          cv.id = 'sheet';
          const w = 640;
          const h = Math.round((w * innerHeight) / innerWidth);
          cv.width = w * cols;
          cv.height = h * Math.ceil(shots.length / cols);
          cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;object-fit:contain;background:#000;z-index:99';
          const g = cv.getContext('2d')!;
          shots.forEach(([name, setup], i) => {
            setup();
            render(STEP);
            const x = (i % cols) * w;
            const y = Math.floor(i / cols) * h;
            g.drawImage(renderer.domElement, x, y, w, h);
            g.font = '700 22px "Barlow Condensed"';
            g.fillStyle = '#fff';
            g.fillText(name, x + 10, y + 26);
          });
          document.body.append(cv);
        },
      },
    });
  }
};

function failed(message: string, graphics = true) {
  const screen = document.getElementById('problem')!;
  screen.hidden = false;
  screen.innerHTML = '<div><strong>Waypoint</strong><p></p><button class="btn primary">Reload</button></div>';
  screen.querySelector('p')!.textContent = message;
  screen.querySelector('button')!.onclick = () => location.reload();
  if (graphics) offerListening(screen.querySelector('div')!);
}

void boot().catch((err) => {
  console.error(err);
  failed('The bus could not leave the depot. Check that your browser can run 3D games, then try again.');
});
