import { version } from '../../package.json';
import { lines } from './lines';

// Local sample strip. Playing a call never takes away a passenger’s voice.
export const birdCues={
  peep:[0,.32],
  doublet:[.45,.75],
  trill:[1.35,1.31],
  sneeze:[2.78,.76],
} as const;
export type BirdCall=keyof typeof birdCues;

// Both the welcome screen and the running service can play Pip's greeting.
// Share only the decoded sample for that context. Never wake the road mixer
// or fetch a remote file from the single-file edition.
const greetings=new WeakMap<AudioContext,Promise<AudioBuffer>>();
export function greeting(ctx:AudioContext,bus:AudioNode,stillHere:()=>boolean,pitch=1,finished?:()=>void){
 let job=greetings.get(ctx);
 if(!job){
   const data=document.getElementById('waypoint-mp3-pip')?.textContent;
   job=fetch(data?'data:audio/mpeg;base64,'+data:`${import.meta.env.BASE_URL}sound/pip.mp3?v=${version}`)
      .then(r=>r.ok?r.arrayBuffer():Promise.reject()).then(bytes=>ctx.decodeAudioData(bytes));
   greetings.set(ctx,job);
 }
 const now=ctx.currentTime;
 void job.then(buffer=>{
   if(!stillHere()||ctx.state==='closed'||ctx.currentTime-now>(finished ? .8 : .25)){finished?.();return}
   const source=ctx.createBufferSource();
   source.buffer=buffer;
   source.playbackRate.value=pitch;
   source.connect(bus);
   source.onended=()=>{source.disconnect();finished?.()};
   source.start();
 }).catch(()=>{if(greetings.get(ctx)===job)greetings.delete(ctx);finished?.()});
}


/** Short local dialogue reels keep all cues from one speaker together. No
 * browser speech, microphone, media elements, analytics or remote services. */
export class Reels {
  private loaded = new Map<string, Promise<AudioBuffer | undefined>>();
  private playing?: AudioBufferSourceNode;
  private serial = 0;
  private speech: GainNode;
  private bed: GainNode;
  private wash: GainNode;
  private flight: GainNode;
  private flying = false;
  private playingFlight = false;
  private room: GainNode;
  private playingBed = false;
  private playingWater = false;
  private inside = false;
  private music = true;
  private talk = true;
  private quiet = false;
  private previous = '';
  private cooldown = 0;
  private until = 0;
  private roomEcho: DelayNode;

  constructor(
    private ctx: AudioContext,
    output: AudioNode,
    music: AudioNode = output,
    ambient: AudioNode = output,
  ) {
    const bus = (amount: number, destination = output) => {
      const g = ctx.createGain();
      g.gain.value = amount;
      g.connect(destination);
      return g;
    };
    this.speech = bus(1.3);
    this.bed = bus(0, music);
    this.wash = bus(0, ambient);
    this.flight = bus(0, music);
    this.room = bus(0);
    this.roomEcho = ctx.createDelay(0.4);
    this.roomEcho.delayTime.value = 0.12;
    const filter = ctx.createBiquadFilter();
    filter.frequency.value = 2700;
    this.speech.connect(this.roomEcho).connect(filter).connect(this.room);
  }
  private async file(id: string) {
    if (!lines[id] && id !== 'atrium' && id !== 'water' && id !== 'updraft' && id !== 'nest') return;
    if (this.loaded.has(id)) {
      const old = this.loaded.get(id)!;
      this.loaded.delete(id);
      this.loaded.set(id, old);
      return old;
    }
    // The optional standalone edition has no origin to serve relative URLs.
    // Decode just the requested reel there too, and leave the rest on disk.
    const embedded = document.getElementById('waypoint-mp3-' + id)?.textContent;
    // Reel offsets change when a line is recut. A new build must not
    // pair yesterday's cached recording with today's cue sheet.
    const job = fetch(
      embedded ? 'data:audio/mpeg;base64,' + embedded : `${import.meta.env.BASE_URL}sound/${id}.mp3?v=${version}`,
    )
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject()))
      .then((bytes) => this.ctx.decodeAudioData(bytes))
      .catch(() => {
        if (this.loaded.get(id) === job) this.loaded.delete(id);
        return undefined;
      });
    this.loaded.set(id, job);
    // An hour of revisiting each neighbour shouldn't keep the whole cast decoded.
    const voices = [...this.loaded.keys()].filter((k) => !!lines[k]);
    if (voices.length > 4) this.loaded.delete(voices[0]);
    return job;
  }
  prime(reel: string) {
    if (this.talk && !this.quiet) void this.file(reel);
  }
  private flock=new Set<AudioBufferSourceNode>();
  private flockID=0;
  async call(name:BirdCall,output:AudioNode,pitch:number){
    if(!this.inside||this.quiet)return;
    const when=this.ctx.currentTime, stamp=this.flockID;
    const samples=await this.file('nest');
    // Discard a delayed call if the player has left the bus or if its little
    // beak would have closed already. Warm the cache on entry.
    if(!samples || stamp!==this.flockID || !this.inside || this.quiet || this.ctx.currentTime-when>.166)return;
    const [offset,length]=birdCues[name];
    const sound=this.ctx.createBufferSource();
    sound.buffer=samples;
    sound.playbackRate.value=pitch;
    sound.connect(output);
    this.flock.add(sound);
    sound.onended=()=>{this.flock.delete(sound);sound.disconnect()};
    sound.start(0,offset,length);
  }
  private async loop(id: 'atrium' | 'water' | 'updraft', mix: GainNode) {
    const buf = await this.file(id);
    if (!buf) {
      if (id === 'atrium') this.playingBed = false;
      else if (id === 'water') this.playingWater = false;
      else this.playingFlight = false;
      return;
    }
    const node = this.ctx.createBufferSource();
    node.buffer = buf;
    node.loop = true;
    node.connect(mix);
    node.start();
  }
  air(on: boolean) {
    if (on !== this.flying) {
      this.flying = on;
      this.levels();
    }
  }
  private levels() {
    const now = this.ctx.currentTime;
    const speech = !!this.playing;
    this.room.gain.setTargetAtTime(this.inside ? 0.1 : 0, now, 0.08);
    const hall = this.inside && !this.flying,
      sky = this.inside && this.flying;
    this.wash.gain.setTargetAtTime(hall ? 0.29 : 0, now, 0.36);
    this.bed.gain.setTargetAtTime(hall && this.music ? (speech ? 0.14 : 0.38) : 0, now, speech ? 0.085 : 0.38);
    this.flight.gain.setTargetAtTime(sky && this.music ? (speech ? 0.135 : 0.37) : 0, now, speech ? 0.085 : 0.34);
    if (!this.inside || this.quiet) return;
    if(!sky && !this.loaded.has('nest'))void this.file('nest');
    if (sky) {
      if (!this.playingFlight && this.music) {
        this.playingFlight = true;
        void this.loop('updraft', this.flight);
      }
      return;
    }
    if (!this.playingBed && this.music) {
      this.playingBed = true;
      void this.loop('atrium', this.bed);
    }
    if (!this.playingWater) {
      this.playingWater = true;
      void this.loop('water', this.wash);
    }
  }
  set(inside: boolean, music: boolean, talk: boolean, quiet: boolean) {
    if (this.inside !== inside || !talk || quiet) this.stop();
    if(!inside||quiet){
      this.flockID++;
      for(const act of this.flock)act.stop();
      this.flock.clear();
    }
    this.inside = inside;
    this.music = music;
    this.talk = talk;
    this.quiet = quiet;
    this.levels();
  }
  stop() {
    this.serial++;
    if (this.playing) {
      this.playing.onended = null;
      this.playing.stop();
      this.playing.disconnect();
    }
    this.playing = undefined;
    this.until = 0;
    this.levels();
  }
  get speaking() {
    return this.ctx.currentTime < this.until;
  }
  private cueStart = 0;
  // Playback position within this isolated line. While decoding let the
  // caller hold the first frame. A missing reel uses the animation clock.
  elapsed(id: string, key: string) {
    if (this.previous !== id + key || !this.speaking) return;
    if (!this.playing) return 0;
    return Math.max(0, this.ctx.currentTime - this.cueStart - lines[id][key][1]);
  }
  cue(id: string, key: string, priority: 'line' | 'chatter' | 'stop' = 'line') {
    const line = lines[id]?.[key];
    if (!line || this.quiet || !this.talk) return;
    const request = this.ctx.currentTime;
    if (priority !== 'line' && this.speaking) return;
    if (priority === 'chatter' && this.previous === id + key && this.cooldown > request) return;
    this.stop();
    this.previous = id + key;
    this.cooldown = request + 15;
    this.until = request + line[2] + 1.5;
    const ticket = this.serial;
    void this.file(id).then((buf) => {
      if (ticket !== this.serial) return;
      if (!buf || (priority !== 'line' && this.ctx.currentTime - request > 2.5)) {
        this.until = 0;
        return;
      }
      const source = this.ctx.createBufferSource();
      source.buffer = buf;
      source.connect(this.speech);
      source.onended = () => {
        source.disconnect();
        if (ticket !== this.serial) return;
        this.playing = undefined;
        this.until = 0;
        this.levels();
      };
      this.playing = source;
      this.cueStart = this.ctx.currentTime - line[1];
      this.until = this.ctx.currentTime + line[2];
      this.levels();
      source.start(0, line[1], line[2]);
    });
  }
}
