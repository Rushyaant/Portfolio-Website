// Menu sounds and background music for royal.html, imported by the royal bundle. Off until the visitor turns Sound on.
// When a sound file changes, raise ?v= below, in the bundle's import and in royal.html, or browsers may reuse the old copy.
// Hits and clicks are cut from Romain Raynal's Open Sounds clips (free for commercial use):
// https://www.romainraynal.fr/en/opensounds  The whooshes are synthesized.
// music.mp3 is an original synthesized loop.
const enabled = () => { try { return sessionStorage.getItem('royal-sound') === 'true'; } catch { return false; } };
const buffers = {};
let context, music;

function load(name) {
  return buffers[name] ??= fetch(new URL(`../royal-assets/sounds/${name}?v=2`, import.meta.url))
    .then(r => { if (!r.ok) throw new Error(`${name}: ${r.status}`); return r.arrayBuffer(); })
    .then(data => new OfflineAudioContext(1, 1, 44100).decodeAudioData(data));
}

// Runs on page load and whenever Sound is switched.
export function preload() {
  syncMusic();
  if (enabled()) for (const name of ['move.wav', 'switch.wav', 'open.wav', 'back.wav', 'enter.wav']) load(name).catch(() => { delete buffers[name]; });
}

async function syncMusic() {
  if (!enabled()) {
    if (music?.source) {
      music.gain.gain.setTargetAtTime(0, context.currentTime, .1);
      music.source.stop(context.currentTime + .6);
    }
    music = undefined;
    return;
  }
  if (music || navigator.userActivation?.hasBeenActive === false) return;
  const mine = music = {};
  try {
    context ??= new AudioContext({ latencyHint: 'interactive' });
    const [buffer] = await Promise.all([load('music.mp3'), context.resume()]);
    if (music !== mine) return; // switched off while loading
    mine.gain = context.createGain();
    mine.gain.gain.value = 0;
    mine.gain.gain.setTargetAtTime(.35, context.currentTime, .6);
    mine.source = context.createBufferSource();
    // The file repeats half a second at each end, so the loop hides the padding MP3 adds.
    Object.assign(mine.source, { buffer, loop: true, loopStart: .25, loopEnd: .25 + 64 * 60 / 78 });
    mine.source.connect(mine.gain).connect(context.destination);
    mine.source.start(0, .5);
  } catch { delete buffers['music.mp3']; if (music === mine) music = undefined; }
}

// With Sound already on after a reload, browsers allow music only from the first click or key press.
for (const event of ['pointerup', 'keydown']) addEventListener(event, syncMusic);
document.addEventListener('visibilitychange', () => { document.hidden ? context?.suspend() : enabled() && context?.resume(); });

export async function play(name, maxDelay = 250) {
  name += '.wav';
  // Before the first click or key press, browsers queue audio and would play it late.
  if (!enabled() || navigator.userActivation?.hasBeenActive === false) return;
  const asked = performance.now();
  try {
    context ??= new AudioContext({ latencyHint: 'interactive' });
    const [buffer] = await Promise.all([load(name), context.resume()]);
    if (performance.now() - asked > maxDelay || !enabled()) return; // too late to match the movement
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.connect(context.destination);
    source.start();
  } catch { delete buffers[name]; } // sound is decoration; never break navigation
}

preload();
