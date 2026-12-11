const failed = new Set();
const DEF_KEY = 'eq_settings';

async function ensureOffscreen() {
  const c = await chrome.runtime.getContexts({ contextTypes: ['OFFSCREEN_DOCUMENT'] });
  if (c.length) return;
  await chrome.offscreen.createDocument({
    url: 'offscreen.html',
    reasons: ['USER_MEDIA'],
    justification: 'Equalizer audio processing',
  });
}
const off = (m) => chrome.runtime.sendMessage({ target: 'off', ...m });
const getSettings = async () => (await chrome.storage.local.get(DEF_KEY))[DEF_KEY] || {};

async function list() {
  try {
    return (await off({ type: 'list' })) || [];
  } catch {
    return [];
  }
}
async function capture(tabId) {
  const have = await list();
  if (have.includes(tabId)) return true;
  try {
    await ensureOffscreen();
    const streamId = await chrome.tabCapture.getMediaStreamId({ targetTabId: tabId });
    const r = await off({ type: 'add', tabId, streamId, settings: await getSettings() });
    if (!r || !r.ok) throw new Error('fail');
    failed.delete(tabId);
    return true;
  } catch (e) {
    failed.add(tabId);
    return false;
  }
}
async function release(tabId) {
  try {
    await off({ type: 'remove', tabId });
  } catch {}
}

async function sync() {
  const s = await getSettings();
  const have = await list();
  if (s.mode === 'tabs') {
    const want = s.tabs || [];
    for (const id of have) if (!want.includes(id)) await release(id);
    for (const id of want) await capture(id);
  } else {
    const tabs = await chrome.tabs.query({ audible: true });
    for (const t of tabs) await capture(t.id);
  }
}

chrome.tabs.onUpdated.addListener((id, info) => {
  if (info.audible) sync();
  if (info.status === 'loading') failed.delete(id);
});
chrome.tabs.onRemoved.addListener((id) => {
  failed.delete(id);
  release(id);
});

chrome.runtime.onMessage.addListener((m, _s, send) => {
  if (m.target !== 'bg') return;
  (async () => {
    if (m.type === 'capture') send({ ok: await capture(m.tabId) });
    else if (m.type === 'release') {
      await release(m.tabId);
      send({ ok: true });
    } else if (m.type === 'sync') {
      await sync();
      send({ ok: true });
    } else if (m.type === 'status') send({ active: await list(), failed: [...failed] });
  })();
  return true;
});
