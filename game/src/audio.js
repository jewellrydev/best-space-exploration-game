// Sound, synthesized live with WebAudio — no audio files, nothing over the network.
// A scan ping, a discovery chime, a hull thud and a short victory fanfare.
export function createAudio() {
  let ctx = null;
  function ensure() {
    if (!ctx) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(freq, dur, type, vol, when = 0, slide = 0) {
    const ac = ensure();
    if (!ac) return;
    const t0 = ac.currentTime + when;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }
  return {
    unlock() { ensure(); },
    scan() { tone(880, 0.35, 'sine', 0.12, 0, -520); tone(1320, 0.18, 'sine', 0.05, 0.05); },
    chime() { tone(660, 0.22, 'triangle', 0.14); tone(990, 0.3, 'triangle', 0.12, 0.09); },
    thud() { tone(90, 0.25, 'sawtooth', 0.16, 0, -40); },
    click() { tone(1200, 0.06, 'square', 0.05); },
    fanfare() {
      [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.4, 'triangle', 0.13, i * 0.13));
      tone(1319, 0.7, 'triangle', 0.12, 0.55);
    },
  };
}
