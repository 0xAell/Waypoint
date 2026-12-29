/** A short damped oscillator in the cab frame. The analytic step keeps
 * a long frame from kicking the key, the strap or the tea out of place.
 * x and z are the offsets across and along the coach respectively. */
export class Swing {
  x = 0;
  z = 0;
  private dx = 0;
  private dz = 0;
  private rate: number;
  constructor(
    private spring: number,
    private loss: number,
    private limit: number,
  ) {
    this.rate = Math.sqrt(spring - loss * loss);
  }

  pushLeft(at: number) {
    if (this.x > at) {
      this.x = Math.max(-this.limit, at);
      this.dx = 0;
    }
  }

  update(dt: number, across: number, along: number, reduced: boolean) {
    if (reduced) {
      this.x = this.z = this.dx = this.dz = 0;
      return;
    }
    const k = Math.min(1, this.limit / Math.max(1e-5, Math.hypot(across, along)));
    const x = across * k,
      z = along * k;
    const fall = Math.exp(-dt * this.loss),
      phase = this.rate * dt;
    const b = (fall * Math.sin(phase)) / this.rate;
    const a = fall * Math.cos(phase),
      u = a + b * this.loss,
      v = a - b * this.loss;
    const i = this.x - x,
      j = this.z - z;
    this.x = x + u * i + b * this.dx;
    this.z = z + u * j + b * this.dz;
    this.dx = v * this.dx - this.spring * b * i;
    this.dz = v * this.dz - this.spring * b * j;
    const r = Math.hypot(this.x, this.z);
    if (r > this.limit) {
      this.x *= this.limit / r;
      this.z *= this.limit / r;
      this.dx = this.dz = 0;
    }
  }
}
