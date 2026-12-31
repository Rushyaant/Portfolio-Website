// Menu sounds for royal.html, imported by the royal bundle. Off until the visitor turns Sound on in System.
// Hits and clicks are cut from Romain Raynal's Open Sounds clips (free for commercial use):
// https://www.romainraynal.fr/en/opensounds  The whooshes are synthesized.
const enabled = () => { try { return sessionStorage.getItem('royal-sound') === 'true'; } catch { return false; } };
const buffers = {};
let context;

function load(name) {
  return buffers[name] ??= fetch(new URL(`../royal-assets/sounds/${name}.wav`, import.meta.url))
    .then(r => { if (!r.ok) throw new Error(`${name}: ${r.status}`); return r.arrayBuffer(); })
    .then(data => new OfflineAudioContext(1, 1, 44100).decodeAudioData(data));
}

export function preload() {
  if (enabled()) for (const name of ['move', 'switch', 'open', 'back', 'enter']) load(name).catch(() => { delete buffers[name]; });
}

export async function play(name, maxDelay = 250) {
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
