const ctx = new AudioContext({ latencyHint: "interactive" });
const mix = ctx.createGain(),
  preamp = ctx.createGain();
const limiter = ctx.createDynamicsCompressor();
const analyser = ctx.createAnalyser();
analyser.fftSize = 4096;
analyser.smoothingTimeConstant = 0.78;
const BAND_FREQS = [32, 64, 125, 250, 500, 1000, 2000, 4000, 8000, 16000];
const filters = BAND_FREQS.map((f, i) => {
  const b = ctx.createBiquadFilter();
  b.type = i === 0 ? "lowshelf" : i === 9 ? "highshelf" : "peaking";
  b.frequency.value = f;
  b.Q.value = 1;
  return b;
});
limiter.attack.value = 0.003;
limiter.release.value = 0.12;
limiter.knee.value = 0;
let node = mix;
mix.connect(preamp);
node = preamp;
filters.forEach((f) => {
  node.connect(f);
  node = f;
});
node.connect(limiter);
limiter.connect(analyser);
analyser.connect(ctx.destination);

const streams = new Map();
let viz = false;
const dbToGain = (db) => Math.pow(10, db / 20);

function applySettings(s) {
  if (!s || !s.bands) return;
  const t = ctx.currentTime,
    on = s.enabled !== false;
  preamp.gain.setTargetAtTime(on ? dbToGain(s.preamp || 0) : 1, t, 0.04);
  filters.forEach((f, i) => {
    const b = s.bands[i];
    f.type = b.type;
    f.frequency.setTargetAtTime(b.f, t, 0.04);
    f.Q.setTargetAtTime(b.q, t, 0.04);
    f.gain.setTargetAtTime(on ? b.g : 0, t, 0.04);
  });
  const lim = on && s.limiter !== false;
  limiter.threshold.setTargetAtTime(lim ? -4 : 0, t, 0.04);
  limiter.ratio.setTargetAtTime(lim ? 20 : 1, t, 0.04);
}

async function addStream(tabId, streamId) {
  if (streams.has(tabId)) return true;
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: { mandatory: { chromeMediaSource: "tab", chromeMediaSourceId: streamId } },
  });
  const src = ctx.createMediaStreamSource(stream);
  src.connect(mix);
  streams.set(tabId, { stream, src });
  stream.getAudioTracks()[0].onended = () => removeStream(tabId);
  await ctx.resume();
  return true;
}
function removeStream(tabId) {
  const e = streams.get(tabId);
  if (!e) return;
  e.src.disconnect();
  e.stream.getTracks().forEach((t) => t.stop());
  streams.delete(tabId);
}

chrome.runtime.onMessage.addListener((m, _s, send) => {
  if (m.target !== "off") return;
  if (m.type === "settings") applySettings(m.settings);
  else if (m.type === "viz") viz = m.on;
  else if (m.type === "list") send([...streams.keys()]);
  else if (m.type === "remove") {
    removeStream(m.tabId);
    send({ ok: true });
  } else if (m.type === "add") {
    applySettings(m.settings);
    addStream(m.tabId, m.streamId)
      .then(() => send({ ok: true }))
      .catch(() => send({ ok: false }));
    return true;
  }
});

const BIN_COUNT = 64,
  bins = new Uint8Array(analyser.frequencyBinCount);
setInterval(() => {
  if (!viz || !streams.size) return;
  analyser.getByteFrequencyData(bins);
  const nyq = ctx.sampleRate / 2,
    out = new Array(BIN_COUNT);
  for (let i = 0; i < BIN_COUNT; i++) {
    const a = 20 * Math.pow(1000, i / BIN_COUNT),
      b = 20 * Math.pow(1000, (i + 1) / BIN_COUNT);
    let i0 = Math.floor((a / nyq) * bins.length),
      i1 = Math.max(i0 + 1, Math.ceil((b / nyq) * bins.length)),
      m = 0;
    for (let k = i0; k < i1; k++) m = Math.max(m, bins[k]);
    out[i] = m;
  }
  chrome.runtime.sendMessage({ target: "popup", type: "fft", data: out }).catch(() => {
    viz = false;
  });
}, 33);
