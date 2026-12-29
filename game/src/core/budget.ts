const steps = [1, 0.875, 0.75, 0.64] as const;

/**
 * Keep the same shaders while the bus moves. A full change of lighting
 * model invalidates hundreds of programs just when the device is busiest.
 * Adjust the size of the negative instead. Type is composited separately.
 */
export class FrameBudget {
  private level = 0;
  private pressure = 0;
  private spare = 0;
  private grace = 0.61;
  private tries = 0;
  private run = 0;
  private climbing = false;

  get scale() {
    return steps[this.level];
  }
  get multisample() {
    return this.level < 2;
  }
  get mirrors() {
    return !this.level;
  }
  get small() {
    return this.level >= 2;
  }
  get shadeInterval() {
    return this.level === 0 ? 1 : 2;
  }

  reset() {
    this.level = 0;
    this.tries = 0;
    this.climbing = false;
    this.rest(0.61);
  }

  private rest(seconds: number) {
    this.grace = seconds;
    this.pressure = this.spare = this.run = 0;
  }

  /**
   * Return true once per size change. Ignore the first frame after a
   * pause and single long uploads. Staying at 30 Hz on a battery saver
   * doesn't by itself ask for a blurrier picture.
   */
  frame(seconds: number, focused: boolean) {
    if (!focused || !Number.isFinite(seconds) || seconds <= 0) {
      this.rest(0.38);
      return false;
    }
    if (this.grace > 0) {
      this.grace -= Math.min(0.05, seconds);
      return false;
    }
    seconds = Math.min(0.1, seconds);
    const slow = seconds > 0.0352;
    this.pressure = Math.max(0, this.pressure + (slow ? Math.min(0.074, seconds) : -0.023));
    this.spare = Math.max(0, this.spare + (seconds < 0.0225 ? seconds : -0.061));
    this.run += seconds;
    if (this.pressure > 1.56 && this.level < steps.length - 1) {
      ++this.level;
      // Back off on repeated failed climbs. A flat battery at the
      // beginning of a shift should not lock the next shift to 64%.
      if (this.climbing && this.run < 4) this.tries = Math.min(3, this.tries + 1);
      this.climbing = false;
      this.rest(0.7);
      return true;
    }
    if (this.level && this.spare > 6 * (1 + this.tries)) {
      --this.level;
      this.climbing = true;
      this.rest(0.65);
      return true;
    }
    return false;
  }
}
