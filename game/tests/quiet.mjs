// --mute-audio alone does not reliably cover OS speech synthesis.
// Disconnect only the automated page's final output. Audio graphs, mute
// controls and scheduled effects can still be exercised by the tests.
export function quietPage(probe) {
  Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: undefined });
  // Chromium can report "running" yet stop its hardware clock when no
  // audio device is awake. Its built-in silent sink keeps Web Audio time
  // advancing without opening a speaker. Keep the output guard below too.
  if (window.AudioContext && 'setSinkId' in AudioContext.prototype) {
    const Native = window.AudioContext;
    window.AudioContext = class extends Native {
      constructor(options) {
        super({ ...options, sinkId: { type: 'none' } });
      }
    };
  }
  if (window.AudioNode) {
    const connect = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function (destination, ...rest) {
      // OfflineAudioContext renders into memory, so waveform tests can still
      // measure an effect. Every connection to a live speaker stays blocked.
      const offline = window.OfflineAudioContext && this.context instanceof window.OfflineAudioContext;
      if (!offline && destination === this.context.destination) {
        // Test the final mix, including the user's own mute button. An
        // analyser works as an unconnected terminal node. Its output
        // never reaches the hardware. Only a peak value leaves the page.
        if (probe === 'master' && this instanceof WaveShaperNode) {
          const meter = this.context.createAnalyser();
          meter.fftSize = 2048;
          const samples = new Float32Array(meter.fftSize);
          connect.call(this, meter);
          window.waypointPeak = () => {
            meter.getFloatTimeDomainData(samples);
            let peak = 0;
            for (const v of samples) peak = Math.max(peak, Math.abs(v));
            return peak;
          };
        }
        return destination;
      }
      return connect.call(this, destination, ...rest);
    };
  }
}
