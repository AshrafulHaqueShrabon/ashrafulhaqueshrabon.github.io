// The light/dark toggle's click sound, played with the Web Audio API: a real recorded switch
// click (assets/sounds/switch.wav), slowed down a little and given a warmer low end, played
// quietly. The recording is from Kenney's free "UI Audio" pack (CC0, kenney.nl).
//
// Browsers only allow a page to make sound after the visitor has clicked, tapped or pressed a
// key on it, so the audio engine starts on the visitor's very first one.
// To make the click louder or quieter, change SWITCH_VOLUME (1 is the loudest, 0 is off).

const SWITCH_FILE = 'assets/sounds/switch.wav';
const SWITCH_VOLUME = 0.05; // a soft click, heard but never loud
const SAMPLE_RATE = 48000;

let ctx = null;
let output = null;

// The recording is downloaded and decoded in the background while the page loads (an offline
// decoder is used, so nothing tries to make sound before the visitor has interacted with the page).
let switchBuffer = null;
const switchReady =
  typeof OfflineAudioContext === 'function'
    ? fetch(SWITCH_FILE)
        .then((res) => (res.ok ? res.arrayBuffer() : Promise.reject(new Error(`HTTP ${res.status}`))))
        .then((data) => new OfflineAudioContext(1, 1, SAMPLE_RATE).decodeAudioData(data))
        .then((buffer) => (switchBuffer = buffer))
        .catch(() => null)
    : Promise.resolve(null);

/**
 * Start (or wake up) the audio engine. Browsers only allow this inside a click, tap or key press,
 * so it runs on the visitor's very first one, wherever it lands on the page.
 */
function unlock() {
  if (!ctx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    try {
      ctx = new AudioCtx({ latencyHint: 'interactive' });
    } catch {
      try {
        ctx = new AudioCtx();
      } catch {
        return;
      }
    }
    output = ctx.createGain();
    output.connect(ctx.destination);
    // A silent blip wakes the speakers up now, so the first real sound isn't late.
    try {
      const blip = ctx.createBufferSource();
      blip.buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
      blip.connect(output);
      blip.start();
    } catch {
      /* fine */
    }
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
}

for (const type of ['pointerdown', 'mousedown', 'touchend', 'keydown', 'click']) {
  window.addEventListener(type, unlock, { capture: true, passive: true });
}

function play(buffer, volume) {
  if (!ctx || !buffer) return;
  const start = () => {
    try {
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      const gain = ctx.createGain();
      gain.gain.value = volume;
      source.connect(gain).connect(output);
      source.start();
    } catch {
      /* sound is optional */
    }
  };
  if (ctx.state === 'running') start();
  else if (ctx.state === 'suspended') ctx.resume().then(start).catch(() => {});
}

/** The light/dark toggle click. Call it from the click handler. */
export function switchSound() {
  unlock();
  if (switchBuffer) play(switchBuffer, SWITCH_VOLUME);
  else switchReady.then((buffer) => play(buffer, SWITCH_VOLUME));
}
