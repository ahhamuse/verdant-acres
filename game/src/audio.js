// Tiny WebAudio bleeps, no assets: a soft pluck for planting, a splash
// arpeggio for watering, a bright chime for harvest. Silent until the
// player first interacts, as browsers require.
export function createAudio() {
  let context = null;
  function ensure() {
    if (context) return context;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      context = AudioContext ? new AudioContext() : null;
    } catch { context = null; }
    return context;
  }
  function tone(freq, at, dur, type = 'sine', gain = 0.08) {
    const ctx = ensure();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    amp.gain.setValueAtTime(gain, ctx.currentTime + at);
    amp.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + at + dur);
    osc.connect(amp).connect(ctx.destination);
    osc.start(ctx.currentTime + at);
    osc.stop(ctx.currentTime + at + dur);
  }
  return {
    unlock() { ensure(); },
    plant() { tone(420, 0, 0.12, 'triangle'); tone(560, 0.08, 0.14, 'triangle'); },
    water() { tone(880, 0, 0.08, 'sine', 0.05); tone(660, 0.07, 0.08, 'sine', 0.05); tone(990, 0.14, 0.1, 'sine', 0.05); },
    harvest() { tone(523, 0, 0.12, 'triangle'); tone(659, 0.09, 0.12, 'triangle'); tone(784, 0.18, 0.2, 'triangle'); },
    error() { tone(180, 0, 0.15, 'square', 0.04); },
  };
}
