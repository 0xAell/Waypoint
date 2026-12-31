import type * as T from 'three';

// One per approach. Renderer restores replace WebGLInfo even though
// the WebGLRenderer itself lives on. Never query the old context.
export class LinkQueue {
  private device?: T.WebGLInfo;
  private completion?: number;
  private pending: T.WebGLProgram[] = [];

  clear() {
    this.device = undefined;
    this.pending.length = 0;
  }

  resetIfChanged(renderer: T.WebGLRenderer) {
    if (this.device === renderer.info) return false;
    this.clear();
    this.device = renderer.info;
    this.completion = renderer
      .getContext()
      .getExtension('KHR_parallel_shader_compile')?.COMPLETION_STATUS_KHR;
    return true;
  }

  collect(renderer: T.WebGLRenderer, first: number) {
    const programs = renderer.info.programs;
    if (!programs || programs.length <= first) return;
    for (let i = first; i < programs.length; i++) this.pending.push(programs[i]);
    // Offscreen passes don't guarantee a frame boundary.
    renderer.getContext().flush();
  }

  // Linking is asynchronous where supported. Three defers the first
  // location queries until getUniforms, so compile alone would still
  // charge every shader to the first frame on the new road. Pick up
  // only programs made for this visit, a couple per approach frame.
  resolve(renderer: T.WebGLRenderer) {
    if (!this.pending.length) return;
    const gl = renderer.getContext();
    const until = performance.now() + 1.23;
    // A large shader can be queued in front of several cheaper ones.
    // Rotate still-linking programs without spending a completion slot.
    // Keep both the wall-time and the number of actual lookups bounded.
    const n = Math.min(16, this.pending.length);
    let ready = 0;
    for (let i = 0; i < n && ready < 2; i++) {
      const q = this.pending.shift()!;
      if (!q.program || !renderer.info.programs?.includes(q)) continue;
      if (this.completion && !gl.getProgramParameter(q.program as WebGLProgram, this.completion)) {
        this.pending.push(q);
      } else {
        q.getUniforms();
        ready++;
      }
      if (performance.now() >= until) break;
    }
  }
}
