// Plays the short notification sounds. Generated with WebAudio, so no audio files are shipped.
let ctx;

function tone(freq, start, duration, type = 'sine', peak = 0.18) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.0001, ctx.currentTime + start);
  gain.gain.exponentialRampToValueAtTime(peak, ctx.currentTime + start + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + start + duration);
  osc.connect(gain).connect(ctx.destination);
  osc.start(ctx.currentTime + start);
  osc.stop(ctx.currentTime + start + duration + 0.02);
}

async function play(kind) {
  ctx = ctx || new AudioContext();
  if (ctx.state === 'suspended') await ctx.resume();
  if (kind === 'error') {
    tone(330, 0, 0.18, 'triangle', 0.16);
    tone(247, 0.16, 0.28, 'triangle', 0.16);
  } else if (kind === 'warn') {
    tone(587, 0, 0.16);
    tone(523, 0.13, 0.26);
  } else {
    // Soft two-note "ding" (E6 -> A6)
    tone(1318.5, 0, 0.22);
    tone(1760, 0.11, 0.38);
  }
}

chrome.runtime.onMessage.addListener((msg) => {
  if (msg && msg.target === 'offscreen' && msg.type === 'PLAY_SOUND') play(msg.kind);
});
