const $ = (id) => document.getElementById(id);
const KEY = 'eq_settings',
  CK = 'eq_custom';
const F = [32, 64, 125, 250, 500, 1000, 2000, 4000, 8000, 16000];
const TYPES = F.map((_, i) => (i === 0 ? 'lowshelf' : i === 9 ? 'highshelf' : 'peaking'));
const PRESETS = {
  Flat: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  'Bass Boost': [7, 6, 5, 3, 1, 0, 0, 0, 0, 0],
  'Bass Cut': [-6, -5, -4, -2, 0, 0, 0, 0, 0, 0],
  'Treble Boost': [0, 0, 0, 0, 0, 1, 3, 5, 6, 7],
  Vocal: [-3, -2, -1, 1, 3, 4, 4, 2, 0, -1],
  Rock: [5, 4, 2, -1, -2, -1, 2, 4, 5, 5],
  Pop: [-1, 2, 4, 5, 3, 0, -1, -1, 1, 2],
  Jazz: [3, 2, 1, 2, -2, -2, 0, 1, 3, 4],
  Classical: [4, 3, 2, 1, -1, -1, 0, 2, 3, 4],
  Electronic: [5, 4, 1, 0, -2, 2, 1, 2, 4, 5],
  'Hip-Hop': [6, 5, 2, 3, -1, -1, 2, 0, 2, 3],
  Speech: [-6, -4, -2, 1, 3, 4, 3, 1, -2, -4],
  Cinema: [4, 3, 1, 0, 0, 1, 2, 3, 3, 2],
  Lounge: [-2, 0, 1, 2, 2, 1, 0, -1, 1, 2],
  Night: [3, 2, 1, 0, 0, 0, 0, -1, -2, -3],
  Loudness: [6, 4, 0, 0, -1, 0, -1, 0, 4, 2],
};
const RU2EN = {
  Flat: 'Плоский',
  'Bass Boost': 'Бас+',
  'Bass Cut': 'Бас−',
  'Treble Boost': 'Высокие+',
  Vocal: 'Вокал',
  Rock: 'Рок',
  Pop: 'Поп',
  Jazz: 'Джаз',
  Classical: 'Классика',
  Electronic: 'Электро',
  'Hip-Hop': 'Хип-хоп',
  Speech: 'Речь',
  Cinema: 'Кино',
  Lounge: 'Лаунж',
  Night: 'Ночь',
  Loudness: 'Громкость',
};
const I18N = {
  en: {
    sub: '10-band equalizer',
    all: 'All tabs',
    sel: 'Selected',
    idle: 'no sound — play something',
    more: 'Fine tuning',
    band: 'Band',
    freq: 'Frequency',
    q: 'Q factor',
    pre: 'Preamp',
    lim: 'Limiter (anti-clipping)',
    save: 'Save preset',
    reset: 'Reset',
    off: 'disabled',
    custom: 'Custom preset',
    thisTab: 'this tab',
    needClick: 'click the icon here',
    noTabs: 'No suitable tabs',
    needOpen: 'Open Mono EQ on that tab once',
    resetDone: 'Reset',
    saved: 'Preset saved',
    name: 'Name, then Enter',
    power: 'On / off',
    langTip: 'Language',
    p: {},
  },
  ru: {
    sub: '10-полосный эквалайзер',
    all: 'Все вкладки',
    sel: 'Выбранные',
    idle: 'нет звука — включите музыку',
    more: 'Тонкая настройка',
    band: 'Полоса',
    freq: 'Частота',
    q: 'Добротность Q',
    pre: 'Предусиление',
    lim: 'Лимитер (без перегруза)',
    save: 'Сохранить пресет',
    reset: 'Сброс',
    off: 'отключён',
    custom: 'Свой пресет',
    thisTab: 'эта вкладка',
    needClick: 'нужен клик по иконке',
    noTabs: 'Нет подходящих вкладок',
    needOpen: 'Откройте Mono EQ на этой вкладке один раз',
    resetDone: 'Сброшено',
    saved: 'Пресет сохранён',
    name: 'Название и Enter',
    power: 'Вкл / выкл',
    langTip: 'Язык',
    p: {
      Flat: 'Плоский',
      'Bass Boost': 'Бас+',
      'Bass Cut': 'Бас−',
      'Treble Boost': 'Высокие+',
      Vocal: 'Вокал',
      Rock: 'Рок',
      Pop: 'Поп',
      Jazz: 'Джаз',
      Classical: 'Классика',
      Electronic: 'Электро',
      'Hip-Hop': 'Хип-хоп',
      Speech: 'Речь',
      Cinema: 'Кино',
      Lounge: 'Лаунж',
      Night: 'Ночь',
      Loudness: 'Громкость',
    },
  },
};
const T = (k) => I18N[S.lang][k];
const pn = (id) => I18N[S.lang].p[id] || id;
function applyLang() {
  document.documentElement.lang = S.lang;
  document.querySelectorAll('[data-i]').forEach((e) => (e.textContent = T(e.dataset.i)));
  $('power').title = T('power');
  $('lang').title = T('langTip');
  $('lang').textContent = S.lang.toUpperCase();
}
const defBands = () => F.map((f, i) => ({ f, g: 0, q: 1, type: TYPES[i] }));
let S = {
  lang: 'en',
  enabled: true,
  mode: 'all',
  tabs: [],
  preamp: 0,
  limiter: true,
  preset: 'Flat',
  bands: defBands(),
};
let custom = {},
  sel = 5,
  activeTab = null,
  tabSig = '';
const BIN_COUNT = 64,
  spec = new Array(BIN_COUNT).fill(0),
  disp = new Array(BIN_COUNT).fill(0);
let lastSound = 0,
  lastFft = 0;

const fmt = (f) => (f >= 1000 ? (f / 1000).toFixed(1).replace('.0', '') + 'k' : Math.round(f) + '');
const fmtHz = (f) => (f >= 1000 ? (f / 1000).toFixed(2) + ' kHz' : Math.round(f) + ' Hz');
const toast = (t) => {
  const e = document.createElement('div');
  e.className = 'toast';
  e.textContent = t;
  document.body.appendChild(e);
  requestAnimationFrame(() => e.classList.add('show'));
  setTimeout(() => {
    e.classList.remove('show');
    setTimeout(() => e.remove(), 500);
  }, 2600);
};
const bg = (m) => chrome.runtime.sendMessage({ target: 'bg', ...m }).catch(() => null);
const save = () => {
  chrome.storage.local.set({ [KEY]: S });
  chrome.runtime.sendMessage({ target: 'off', type: 'settings', settings: S }).catch(() => {});
};
const commit = () => {
  render();
  save();
};
const moveInd = (seg, btn) => {
  const i = seg.querySelector('.ind'),
    p = parseFloat(getComputedStyle(seg).paddingLeft);
  i.style.width = btn.offsetWidth + 'px';
  i.style.transform = `translateX(${btn.offsetLeft - p}px)`;
  seg.querySelectorAll('button').forEach((b) => b.classList.toggle('act', b === btn));
};

function applyPreset(name, p, rec) {
  const g = rec ? null : PRESETS[name];
  if (rec) {
    S.bands = rec.bands.map((b) => ({ ...b }));
    S.preamp = rec.preamp;
  } else {
    S.bands.forEach((b, i) => (b.g = g[i]));
    S.preamp = -Math.round(Math.max(0, ...g) * 0.5 * 2) / 2;
  }
  S.preset = name;
  commit();
}
function drawPresets() {
  const box = $('presets');
  box.innerHTML = '';
  const add = (name, fn, del) => {
    const c = document.createElement('button');
    c.className = 'chip' + (S.preset === name ? ' act' : '');
    c.style.animationDelay = box.children.length * 0.03 + 's';
    c.textContent = custom[name] ? name : pn(name);
    c.dataset.id = name;
    c.onclick = (e) => {
      const r = c.getBoundingClientRect(),
        s = Math.max(r.width, r.height) * 2,
        d = document.createElement('span');
      d.className = 'rp';
      d.style.cssText = `width:${s}px;height:${s}px;left:${e.clientX - r.left - s / 2}px;top:${e.clientY - r.top - s / 2}px`;
      c.appendChild(d);
      fn();
    };
    if (del) {
      const x = document.createElement('b');
      x.textContent = '×';
      x.onclick = (e) => {
        e.stopPropagation();
        del();
      };
      c.appendChild(x);
    }
    box.appendChild(c);
  };
  Object.keys(PRESETS).forEach((n) => add(n, () => applyPreset(n)));
  Object.keys(custom).forEach((n) =>
    add(
      n,
      () => applyPreset(n, 0, custom[n]),
      () => {
        delete custom[n];
        chrome.storage.local.set({ [CK]: custom });
        drawPresets();
      },
    ),
  );
}

const TRACK_HEIGHT = 130,
  bandEls = [];
function buildBands() {
  F.forEach((_, i) => {
    const d = document.createElement('div');
    d.className = 'band';
    d.style.animationDelay = 0.3 + i * 0.045 + 's';
    d.innerHTML =
      '<div class="db"></div><div class="trk"><div class="fill"></div><div class="th"></div></div><div class="fq"></div>';
    $('bands').appendChild(d);
    const trk = d.querySelector('.trk'),
      setY = (cy) => {
        const r = trk.getBoundingClientRect();
        let g = Math.round((12 - Math.min(1, Math.max(0, (cy - r.top) / r.height)) * 24) * 2) / 2;
        if (Math.abs(g) < 0.5) g = 0;
        S.bands[i].g = g;
        S.preset = null;
        sel = i;
        commit();
      };
    trk.onpointerdown = (e) => {
      trk.setPointerCapture(e.pointerId);
      trk.classList.add('drag');
      setY(e.clientY);
    };
    trk.onpointermove = (e) => {
      if (trk.classList.contains('drag')) setY(e.clientY);
    };
    trk.onpointerup = () => trk.classList.remove('drag');
    trk.ondblclick = () => {
      S.bands[i].g = 0;
      S.preset = null;
      commit();
    };
    trk.onwheel = (e) => {
      e.preventDefault();
      S.bands[i].g = Math.max(-12, Math.min(12, S.bands[i].g + (e.deltaY < 0 ? 0.5 : -0.5)));
      S.preset = null;
      sel = i;
      commit();
    };
    d.querySelector('.fq').onclick = () => {
      sel = i;
      render();
      if (!$('adv').classList.contains('open')) toggleAdv();
    };
    bandEls.push(d);
  });
}
function toggleAdv() {
  $('adv').classList.toggle('open');
  $('moreBtn').classList.toggle('open');
}

function render() {
  bandEls.forEach((d, i) => {
    const b = S.bands[i],
      y = ((12 - b.g) / 24) * TRACK_HEIGHT,
      mid = TRACK_HEIGHT / 2;
    d.querySelector('.th').style.top = y + 'px';
    const f = d.querySelector('.fill');
    f.style.top = Math.min(y, mid) + 'px';
    f.style.height = Math.abs(y - mid) + 'px';
    const db = d.querySelector('.db');
    db.textContent = (b.g > 0 ? '+' : '') + b.g.toFixed(b.g % 1 ? 1 : 0);
    db.style.color = b.g ? 'var(--hi)' : '';
    d.classList.toggle('sel', i === sel);
    d.querySelector('.fq').textContent = fmt(b.f);
  });
  const b = S.bands[sel];
  $('bn').textContent = sel + 1;
  $('freq').value = Math.round((Math.log10(b.f / 20) / 3) * 1000);
  $('freqO').textContent = fmtHz(b.f);
  $('q').value = b.q;
  $('qO').textContent = b.q.toFixed(2);
  $('pre').value = S.preamp;
  $('preO').textContent = (S.preamp > 0 ? '+' : '') + S.preamp + ' dB';
  moveInd($('typeSeg'), $('typeSeg').querySelector(`[data-t="${b.type}"]`));
  $('lim').classList.toggle('on', S.limiter);
  $('power').classList.toggle('on', S.enabled);
  $('app').classList.toggle('dim', !S.enabled);
  $('app').classList.toggle('off', !S.enabled);
  $('sub').textContent = S.enabled ? (S.preset ? pn(S.preset) : T('custom')) : T('off');
  document
    .querySelectorAll('.chip')
    .forEach((c) => c.classList.toggle('act', c.dataset.id === S.preset));
  moveInd($('mode'), $('mode').querySelector(`[data-m="${S.mode}"]`));
  $('tabsWrap').classList.toggle('open', S.mode === 'tabs');
  calcCurve();
}

async function drawTabs() {
  if (S.mode !== 'tabs') return;
  const st = (await bg({ type: 'status' })) || { active: [], failed: [] };
  const all = (await chrome.tabs.query({})).filter((t) => /^https?:/.test(t.url || ''));
  all.sort((a, b) => b.audible - a.audible || (b.id === activeTab) - (a.id === activeTab));
  const sig = JSON.stringify([all.map((t) => [t.id, t.audible, t.title]), S.tabs, st]);
  if (sig === tabSig) return;
  tabSig = sig;
  const box = $('tabList');
  box.innerHTML = '';
  all.slice(0, 20).forEach((t, k) => {
    const on = S.tabs.includes(t.id),
      row = document.createElement('div');
    row.className = 'tab' + (on ? ' sel' : '');
    row.style.animationDelay = k * 0.04 + 's';
    const note = t.id === activeTab ? T('thisTab') : st.failed.includes(t.id) ? T('needClick') : '';
    row.innerHTML = `<img src="${t.favIconUrl || ''}" onerror="this.style.visibility='hidden'"><span></span>
      ${t.audible ? '<div class="eqi"><i></i><i></i><i></i></div>' : ''}<small>${note}</small><button class="sw${on ? ' on' : ''}"><i></i></button>`;
    row.querySelector('span').textContent = t.title || t.url;
    row.onclick = async () => {
      if (on) {
        S.tabs = S.tabs.filter((x) => x !== t.id);
        save();
        await bg({ type: 'release', tabId: t.id });
      } else {
        const r = await bg({ type: 'capture', tabId: t.id });
        if (r && r.ok) {
          S.tabs.push(t.id);
          save();
        } else toast(T('needOpen'));
      }
      tabSig = '';
      drawTabs();
    };
    box.appendChild(row);
  });
  if (!all.length) box.innerHTML = `<div class="tab"><span>${T('noTabs')}</span></div>`;
}

const cv = $('cv'),
  ctx = cv.getContext('2d'),
  WIDTH = 410,
  HEIGHT = 150,
  dpr = Math.min(2, devicePixelRatio || 1);
cv.width = WIDTH * dpr;
cv.height = HEIGHT * dpr;
ctx.scale(dpr, dpr);
const probeCtx = new OfflineAudioContext(1, 1, 48000),
  probeFilters = F.map(() => probeCtx.createBiquadFilter());
const FREQS = Float32Array.from({ length: 128 }, (_, i) => 20 * Math.pow(1000, i / 127)),
  mag = new Float32Array(128),
  ph = new Float32Array(128);
let targetCurve = new Array(128).fill(0),
  currentCurve = new Array(128).fill(0);
function calcCurve() {
  targetCurve = new Array(128).fill(0);
  probeFilters.forEach((f, i) => {
    const b = S.bands[i];
    f.type = b.type;
    f.frequency.value = b.f;
    f.Q.value = b.q;
    f.gain.value = S.enabled ? b.g : 0;
    f.getFrequencyResponse(FREQS, mag, ph);
    for (let k = 0; k < 128; k++) targetCurve[k] += 20 * Math.log10(mag[k]);
  });
}
const X = (f) => (Math.log10(f / 20) / 3) * WIDTH,
  Y = (db) => HEIGHT / 2 - (db / 15) * (HEIGHT / 2 - 10);
function frame(t) {
  const now = performance.now();
  if (now - lastFft > 400) spec.fill(0);
  for (let i = 0; i < BIN_COUNT; i++)
    disp[i] += (spec[i] - disp[i]) * (spec[i] > disp[i] ? 0.4 : 0.12);
  for (let k = 0; k < 128; k++) currentCurve[k] += (targetCurve[k] - currentCurve[k]) * 0.16;
  ctx.clearRect(0, 0, WIDTH, HEIGHT);
  ctx.strokeStyle = '#26262a';
  ctx.lineWidth = 1;
  ctx.setLineDash([3, 5]);
  [-12, -6, 0, 6, 12].forEach((d) => {
    ctx.beginPath();
    ctx.moveTo(0, Y(d) + 0.5);
    ctx.lineTo(WIDTH, Y(d) + 0.5);
    ctx.stroke();
  });
  [100, 1000, 10000].forEach((f) => {
    ctx.beginPath();
    ctx.moveTo(X(f), 0);
    ctx.lineTo(X(f), HEIGHT);
    ctx.stroke();
  });
  ctx.setLineDash([]);
  const sg = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  sg.addColorStop(0, 'rgba(190,190,196,.34)');
  sg.addColorStop(1, 'rgba(190,190,196,.02)');
  ctx.beginPath();
  ctx.moveTo(0, HEIGHT);
  for (let i = 0; i < BIN_COUNT; i++) {
    const x = (i / (BIN_COUNT - 1)) * WIDTH,
      y = HEIGHT - (disp[i] / 255) * HEIGHT * 0.85;
    i
      ? ctx.quadraticCurveTo(
          ((i - 1) / (BIN_COUNT - 1)) * WIDTH,
          HEIGHT - (disp[i - 1] / 255) * HEIGHT * 0.85,
          (x + ((i - 1) / (BIN_COUNT - 1)) * WIDTH) / 2,
          (y + HEIGHT - (disp[i - 1] / 255) * HEIGHT * 0.85) / 2,
        )
      : ctx.lineTo(x, y);
  }
  ctx.lineTo(WIDTH, HEIGHT);
  ctx.closePath();
  ctx.fillStyle = sg;
  ctx.fill();
  ctx.beginPath();
  FREQS.forEach((f, k) =>
    k ? ctx.lineTo(X(f), Y(currentCurve[k])) : ctx.moveTo(X(f), Y(currentCurve[k])),
  );
  ctx.strokeStyle = '#d4d4d7';
  ctx.lineWidth = 1.8;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.lineTo(WIDTH, Y(0));
  ctx.lineTo(0, Y(0));
  ctx.closePath();
  ctx.fillStyle = 'rgba(200,200,205,.07)';
  ctx.fill();
  S.bands.forEach((b, i) => {
    const k = Math.max(0, Math.min(127, Math.round((Math.log10(b.f / 20) / 3) * 127)));
    const x = X(b.f),
      y = Y(currentCurve[k]),
      r = i === sel ? 4.5 + Math.sin(t / 300) * 0.8 : 2.6;
    if (i === sel) {
      ctx.beginPath();
      ctx.arc(x, y, r + 5, 0, 7);
      ctx.strokeStyle = 'rgba(200,200,205,.25)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 7);
    ctx.fillStyle = i === sel ? '#dcdcdf' : '#8c8c92';
    ctx.fill();
  });
  $('idle').classList.toggle('hide', now - lastSound < 1200);
  requestAnimationFrame(frame);
}
let dragC = false;
const cvBand = (e) => {
  const r = cv.getBoundingClientRect(),
    x = e.clientX - r.left,
    f = 20 * Math.pow(1000, x / r.width);
  let best = 0;
  S.bands.forEach((b, i) => {
    if (Math.abs(Math.log(b.f / f)) < Math.abs(Math.log(S.bands[best].f / f))) best = i;
  });
  sel = best;
  const y = e.clientY - r.top,
    db = ((HEIGHT / 2 - y) / (HEIGHT / 2 - 10)) * 15;
  S.bands[best].g = Math.max(-12, Math.min(12, Math.round(db * 2) / 2));
  S.preset = null;
  commit();
};
cv.onpointerdown = (e) => {
  dragC = true;
  cv.setPointerCapture(e.pointerId);
  cvBand(e);
};
cv.onpointermove = (e) => dragC && cvBand(e);
cv.onpointerup = () => (dragC = false);

chrome.runtime.onMessage.addListener((m) => {
  if (m.target !== 'popup' || m.type !== 'fft') return;
  lastFft = performance.now();
  m.data.forEach((v, i) => (spec[i] = v));
  if (Math.max(...m.data) > 8) lastSound = lastFft;
});

$('lang').onclick = () => {
  S.lang = S.lang === 'en' ? 'ru' : 'en';
  applyLang();
  drawPresets();
  tabSig = '';
  commit();
  drawTabs();
};
$('power').onclick = () => {
  S.enabled = !S.enabled;
  commit();
};
$('mode').onclick = async (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  S.mode = b.dataset.m;
  tabSig = '';
  commit();
  await bg({ type: 'sync' });
  drawTabs();
};
$('typeSeg').onclick = (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  S.bands[sel].type = b.dataset.t;
  S.preset = null;
  commit();
};
$('freq').oninput = (e) => {
  S.bands[sel].f = 20 * Math.pow(1000, e.target.value / 1000);
  S.preset = null;
  commit();
};
$('q').oninput = (e) => {
  S.bands[sel].q = +e.target.value;
  S.preset = null;
  commit();
};
$('pre').oninput = (e) => {
  S.preamp = +e.target.value;
  commit();
};
$('lim').onclick = () => {
  S.limiter = !S.limiter;
  commit();
};
$('moreBtn').onclick = toggleAdv;
$('reset').onclick = () => {
  S.bands = defBands();
  S.preamp = 0;
  S.preset = 'Flat';
  commit();
  toast(T('resetDone'));
};
const saveBtn = $('save');
saveBtn.onclick = () => {
  const r = saveBtn.parentNode,
    inp = document.createElement('input');
  inp.className = 'nm';
  inp.placeholder = T('name');
  inp.maxLength = 14;
  r.replaceChild(inp, saveBtn);
  inp.focus();
  const back = () => inp.parentNode && r.replaceChild(saveBtn, inp);
  inp.onkeydown = (e) => {
    if (e.key === 'Escape') back();
    if (e.key === 'Enter' && inp.value.trim()) {
      const n = inp.value.trim();
      custom[n] = { bands: S.bands.map((b) => ({ ...b })), preamp: S.preamp };
      chrome.storage.local.set({ [CK]: custom });
      S.preset = n;
      back();
      drawPresets();
      render();
      save();
      toast(T('saved'));
    }
  };
  inp.onblur = back;
};

(async () => {
  const d = await chrome.storage.local.get([KEY, CK]);
  if (d[KEY] && d[KEY].bands) S = { ...S, ...d[KEY] };
  custom = d[CK] || {};
  if (RU2EN[S.preset]) S.preset = RU2EN[S.preset];
  const [t] = await chrome.tabs.query({ active: true, currentWindow: true });
  activeTab = t && t.id;
  applyLang();
  buildBands();
  drawPresets();
  render();
  calcCurve();
  currentCurve = targetCurve.slice();
  requestAnimationFrame(frame);
  save();
  chrome.runtime.sendMessage({ target: 'off', type: 'viz', on: true }).catch(() => {});
  if (activeTab && (S.mode === 'all' || S.tabs.includes(activeTab)))
    await bg({ type: 'capture', tabId: activeTab });
  await bg({ type: 'sync' });
  drawTabs();
  setInterval(drawTabs, 1500);
  setInterval(
    () => chrome.runtime.sendMessage({ target: 'off', type: 'viz', on: true }).catch(() => {}),
    2000,
  );
})();
