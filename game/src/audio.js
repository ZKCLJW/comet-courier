// All sound is synthesised with WebAudio: no audio files, nothing to load. A tiny
// sequencer plays a bass-and-arp loop during play; one-shot blips cover shooting,
// kills, pickups and hits. Audio starts on the first user gesture (browser policy);
// staged screenshot scenes stay silent.

export function createAudio() {
  let ctx = null;
  let master = null;
  let musicTimer = 0;
  let step = 0;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.32;
    master.connect(ctx.destination);
    return true;
  }

  function tone(freq, dur, type, vol, slideTo, delay = 0) {
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain).connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noise(dur, vol, delay = 0) {
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const gain = ctx.createGain();
    gain.gain.value = vol;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 900;
    src.connect(filter).connect(gain).connect(master);
    src.start(t0);
  }

  // A minor-key patrol groove: two bars of bass pulse with a sparse sparkle arp.
  const BASS = [110, 0, 110, 0, 130.8, 0, 110, 0, 98, 0, 98, 0, 146.8, 0, 164.8, 0];
  const ARP = [440, 0, 523.25, 0, 659.25, 0, 523.25, 0, 392, 0, 493.88, 0, 587.33, 0, 493.88, 0];

  return {
    unlock() {
      ensure();
    },
    shoot() {
      tone(880, 0.07, 'square', 0.05, 320);
    },
    kill(big) {
      noise(big ? 0.4 : 0.2, big ? 0.5 : 0.28);
      tone(big ? 160 : 220, 0.22, 'sawtooth', 0.16, 40);
    },
    pickup() {
      tone(740, 0.08, 'sine', 0.2);
      tone(1180, 0.12, 'sine', 0.18, null, 0.06);
    },
    hurt() {
      noise(0.3, 0.4);
      tone(300, 0.3, 'sawtooth', 0.22, 60);
    },
    wave() {
      tone(523.25, 0.1, 'triangle', 0.2);
      tone(659.25, 0.1, 'triangle', 0.2, null, 0.09);
      tone(783.99, 0.16, 'triangle', 0.22, null, 0.18);
    },
    over() {
      tone(392, 0.22, 'triangle', 0.22);
      tone(329.63, 0.22, 'triangle', 0.22, null, 0.2);
      tone(261.63, 0.4, 'triangle', 0.24, null, 0.4);
    },
    /** Advance the music sequencer; call every frame while a run is live. */
    tick(dt, playing) {
      if (!ctx || !playing) return;
      musicTimer -= dt;
      if (musicTimer > 0) return;
      musicTimer = 0.135;
      const b = BASS[step % BASS.length];
      const a = ARP[step % ARP.length];
      if (b) tone(b, 0.12, 'triangle', 0.16);
      if (a) tone(a, 0.1, 'sine', 0.05);
      step += 1;
    },
  };
}
