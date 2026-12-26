const STORAGE_KEY = 'mini-world:sound';

export function createSound() {
  let enabled = false;
  try {
    enabled = localStorage.getItem(STORAGE_KEY) === 'true';
  } catch {
    enabled = false;
  }

  let ctx = null;
  let masterGain = null;
  let surfFilter = null;
  let waveTimer = null;

  function ensureContext() {
    if (ctx) return true;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;
    ctx = new AudioCtx();
    masterGain = ctx.createGain();
    masterGain.gain.value = enabled ? 0.55 : 0;
    masterGain.connect(ctx.destination);

    // Continuous gentle ocean surf using filtered noise
    const bufLen = ctx.sampleRate * 3;
    const buf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufLen; i++) {
      const white = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.025 * white) / 1.025;
      data[i] = lastOut * 2.8;
    }

    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;

    surfFilter = ctx.createBiquadFilter();
    surfFilter.type = 'lowpass';
    surfFilter.frequency.value = 340;

    const surfGain = ctx.createGain();
    surfGain.gain.value = 0.22;

    src.connect(surfFilter);
    surfFilter.connect(surfGain);
    surfGain.connect(masterGain);
    src.start();

    scheduleWave();
    return true;
  }

  function playWaveSwell() {
    if (!ctx || !enabled || document.hidden) return;
    const now = ctx.currentTime;
    const bufLen = Math.floor(ctx.sampleRate * 3.5);
    const buf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < bufLen; i++) {
      const w = Math.random() * 2 - 1;
      last = (last + 0.04 * w) / 1.04;
      data[i] = last * 3.2;
    }

    const src = ctx.createBufferSource();
    src.buffer = buf;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(280, now);
    filter.frequency.linearRampToValueAtTime(520, now + 1.4);
    filter.frequency.linearRampToValueAtTime(220, now + 3.4);
    filter.Q.value = 0.9;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.18, now + 1.3);
    g.gain.exponentialRampToValueAtTime(0.001, now + 3.4);

    src.connect(filter);
    filter.connect(g);
    g.connect(masterGain);
    src.start(now);
    src.stop(now + 3.5);
  }

  function scheduleWave() {
    clearTimeout(waveTimer);
    const delay = 6000 + Math.random() * 4000;
    waveTimer = setTimeout(() => {
      playWaveSwell();
      scheduleWave();
    }, delay);
  }

  function unlock() {
    if (!enabled) return;
    if (!ensureContext()) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
  }

  window.addEventListener('pointerdown', unlock, { passive: true });
  window.addEventListener('keydown', unlock, { passive: true });

  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) {
      ctx.suspend().catch(() => {});
    } else if (enabled) {
      ctx.resume().catch(() => {});
    }
  });

  function setEnabled(next) {
    enabled = Boolean(next);
    try {
      localStorage.setItem(STORAGE_KEY, String(enabled));
    } catch {
      // ignore
    }
    if (enabled) {
      if (ensureContext() && ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      if (masterGain && ctx) {
        masterGain.gain.setTargetAtTime(0.55, ctx.currentTime, 0.08);
      }
    } else if (masterGain && ctx) {
      masterGain.gain.setTargetAtTime(0, ctx.currentTime, 0.08);
    }
  }

  function playDoor(isOpen, distance = 15) {
    if (!enabled || !ctx || ctx.state !== 'running') return;
    const atten = Math.max(0.06, Math.min(1, 14 / Math.max(distance, 4)));
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    const baseFreq = isOpen ? 165 : 135;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(isOpen ? 220 : 95, now + 0.14);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.16 * atten, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

    osc.connect(g);
    g.connect(masterGain);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  function playPop(kind = 'house') {
    if (!enabled || !ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';

    if (kind === 'resident') {
      osc.frequency.setValueAtTime(587.3, now);
      osc.frequency.exponentialRampToValueAtTime(784.0, now + 0.08);
    } else if (kind === 'vacant') {
      osc.frequency.setValueAtTime(392.0, now);
      osc.frequency.exponentialRampToValueAtTime(440.0, now + 0.07);
    } else {
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.exponentialRampToValueAtTime(659.25, now + 0.09);
    }

    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

    osc.connect(g);
    g.connect(masterGain);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  return {
    get enabled() {
      return enabled;
    },
    setEnabled,
    playDoor,
    playPop,
  };
}
