const CLIP_PAYLOAD_TYPE = 'ATELIER_CLIP_PAYLOAD';
const CLIP_STORAGE_KEY = 'atelier_pending_linkedin_clip';
const SESSION_STORE_KEY = 'atelier_pending_clips_by_tab';
const PENDING_TTL_MS = 120_000;
const RETRY_DELAYS_MS = [0, 400, 1000];
const MAX_CLIP_TEXT_CHARS = 120_000;
const MAX_PHOTO_BYTES = 1_500_000;

const SECTION_ORDER = [
  'Summary',
  'Experience',
  'Education',
  'Certifications',
  'Skills',
  'Languages',
  'Projects',
  'Volunteering',
  'Recommendations',
  'Awards',
  'Publications',
  'Courses',
];

const pendingMemory = new Map();
const inFlightTabs = new Set();

function isValidAppOrigin(raw) {
  try {
    const parsed = new URL(raw);
    return (
      parsed.protocol === 'https:' ||
      (parsed.protocol === 'http:' &&
        (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1'))
    );
  } catch {
    return false;
  }
}

function isValidLinkedInDetailUrl(raw) {
  try {
    const parsed = new URL(raw);
    const host = parsed.hostname.toLowerCase();
    return (
      parsed.protocol === 'https:' &&
      (host === 'linkedin.com' || host.endsWith('.linkedin.com')) &&
      parsed.pathname.startsWith('/in/')
    );
  } catch {
    return false;
  }
}

function toOriginMatchPattern(rawOrigin) {
  const parsed = new URL(rawOrigin);
  return `${parsed.protocol}//${parsed.hostname}/*`;
}

function emitProgress(message, done, total) {
  try {
    const res = chrome.runtime.sendMessage({
      type: 'CLIP_PROGRESS',
      message,
      done,
      total,
    });
    if (res && typeof res.catch === 'function') {
      res.catch(() => {});
    }
  } catch {
    // Popup may be closed while background capture finishes
  }
}

function injectClipPayload(payload, storageKey) {
  try {
    window.sessionStorage.setItem(storageKey, JSON.stringify(payload));
  } catch {
    // Ignore storage access errors in locked-down contexts
  }
  window.postMessage(payload, window.location.origin);
  if (document.documentElement.dataset.atelierClipReady !== '1') {
    const started = Date.now();
    const timer = setInterval(() => {
      let hasPending = true;
      try {
        hasPending = Boolean(window.sessionStorage.getItem(storageKey));
      } catch {
        hasPending = true;
      }
      if (!hasPending) {
        clearInterval(timer);
        return;
      }
      if (document.documentElement.dataset.atelierClipReady === '1') {
        clearInterval(timer);
        window.postMessage(payload, window.location.origin);
      } else if (Date.now() - started > 8000) {
        clearInterval(timer);
      }
    }, 150);
  }
}

async function readPendingMap() {
  if (chrome.storage?.session) {
    try {
      const result = await chrome.storage.session.get(SESSION_STORE_KEY);
      const raw = result?.[SESSION_STORE_KEY];
      if (raw && typeof raw === 'object') return raw;
    } catch {
      // Fall back to in-memory map if session storage is unavailable
    }
  }
  return Object.fromEntries(pendingMemory.entries());
}

async function writePendingMap(mapObj) {
  pendingMemory.clear();
  for (const [k, v] of Object.entries(mapObj)) {
    pendingMemory.set(k, v);
  }
  if (chrome.storage?.session) {
    try {
      await chrome.storage.session.set({ [SESSION_STORE_KEY]: mapObj });
    } catch {
      // In-memory map still holds the pending entry
    }
  }
}

async function setPendingForTab(tabId, entry) {
  const key = String(tabId);
  const mapObj = await readPendingMap();
  const now = Date.now();
  for (const [k, v] of Object.entries(mapObj)) {
    if (!v || typeof v.expiresAt !== 'number' || v.expiresAt < now) {
      delete mapObj[k];
    }
  }
  mapObj[key] = entry;
  await writePendingMap(mapObj);
}

async function takePendingForTab(tabId) {
  const key = String(tabId);
  const mapObj = await readPendingMap();
  const entry = mapObj[key] || null;
  if (key in mapObj) {
    delete mapObj[key];
    await writePendingMap(mapObj);
  }
  if (!entry || typeof entry.expiresAt !== 'number' || entry.expiresAt < Date.now()) {
    return null;
  }
  return entry;
}

async function removePendingForTab(tabId) {
  const key = String(tabId);
  const mapObj = await readPendingMap();
  if (!(key in mapObj)) return;
  delete mapObj[key];
  await writePendingMap(mapObj);
}

async function setBadgeError(tabId) {
  try {
    await chrome.action.setBadgeBackgroundColor({ color: '#B91C1C', tabId });
    await chrome.action.setBadgeText({ text: '!', tabId });
  } catch {
    // Tab may have closed before badge update
  }
}

async function clearBadge(tabId) {
  try {
    await chrome.action.setBadgeText({ text: '', tabId });
  } catch {
    // Ignore closed-tab badge errors
  }
}

async function runInjectionWithRetry(tabId, payload) {
  let lastErr = null;
  for (let i = 0; i < RETRY_DELAYS_MS.length; i += 1) {
    const delay = RETRY_DELAYS_MS[i];
    if (delay > 0) {
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
    try {
      await chrome.scripting.executeScript({
        target: { tabId },
        func: injectClipPayload,
        args: [payload, CLIP_STORAGE_KEY],
      });
      await clearBadge(tabId);
      return true;
    } catch (err) {
      lastErr = err;
    }
  }
  console.error('[AtelierCV Clipper] Failed to inject clip payload into tab:', tabId, lastErr);
  await setBadgeError(tabId);
  return false;
}

async function flushPendingForTab(tabId, tabHint) {
  if (inFlightTabs.has(tabId)) return;
  inFlightTabs.add(tabId);
  try {
    const entry = await takePendingForTab(tabId);
    if (!entry) return;
    const tab = tabHint || (await chrome.tabs.get(tabId).catch(() => null));
    const url = tab?.url || '';
    if (!url.startsWith(`${entry.appOrigin}/profile`)) {
      await setPendingForTab(tabId, entry);
      return;
    }
    await runInjectionWithRetry(tabId, entry.payload);
  } finally {
    inFlightTabs.delete(tabId);
  }
}

async function fetchPhotoAsDataUrl(photoSrcUrl) {
  if (typeof photoSrcUrl !== 'string' || !photoSrcUrl.startsWith('https://media.licdn.com/')) {
    return undefined;
  }
  try {
    const res = await fetch(photoSrcUrl, { credentials: 'omit' });
    if (!res.ok) return undefined;
    const rawType = (res.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
    const mime = rawType === 'image/jpg' ? 'image/jpeg' : rawType;
    if (mime !== 'image/jpeg' && mime !== 'image/png' && mime !== 'image/webp') {
      return undefined;
    }
    const buf = await res.arrayBuffer();
    if (buf.byteLength === 0 || buf.byteLength > MAX_PHOTO_BYTES) return undefined;
    const bytes = new Uint8Array(buf);
    let binary = '';
    const chunkSize = 8192;
    for (let i = 0; i < bytes.length; i += chunkSize) {
      binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
    }
    return `data:${mime};base64,${btoa(binary)}`;
  } catch {
    return undefined;
  }
}

function waitForTabComplete(tabId, timeoutMs = 10_000) {
  return new Promise((resolve) => {
    let settled = false;
    const done = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      chrome.tabs.onUpdated.removeListener(listener);
      resolve();
    };
    const listener = (updatedId, info) => {
      if (updatedId === tabId && info.status === 'complete') done();
    };
    chrome.tabs.onUpdated.addListener(listener);
    const timer = setTimeout(done, timeoutMs);
    chrome.tabs
      .get(tabId)
      .then((tab) => {
        if (tab && tab.status === 'complete') done();
      })
      .catch(done);
  });
}

async function navigateAndExtractDetail(tabId, url) {
  try {
    const loadPromise = new Promise((resolve) => {
      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        chrome.tabs.onUpdated.removeListener(listener);
        resolve();
      };
      const listener = (updatedId, info) => {
        if (updatedId === tabId && info.status === 'complete') done();
      };
      chrome.tabs.onUpdated.addListener(listener);
      const timer = setTimeout(done, 10_000);
    });
    await chrome.tabs.update(tabId, { url });
    await loadPromise;
    await new Promise((resolve) => setTimeout(resolve, 400));
    const results = await chrome.scripting.executeScript({
      target: { tabId },
      files: ['extract-detail.js'],
    });
    return results && results[0] ? results[0].result : null;
  } catch {
    return null;
  }
}

function buildFinalClipText(extracted, mergedSections, contactHints) {
  const blocks = [];
  const heroLines = Array.isArray(extracted.heroLines) ? [...extracted.heroLines] : [];
  const heroHints = extracted.heroHints && typeof extracted.heroHints === 'object' ? extracted.heroHints : null;
  if (heroHints) {
    const hintPrefix = [heroHints.fullName, heroHints.headline, heroHints.location]
      .filter((v) => typeof v === 'string' && v.trim().length > 0);
    for (let i = hintPrefix.length - 1; i >= 0; i -= 1) {
      if (!heroLines.some((l) => l.toLowerCase() === hintPrefix[i].toLowerCase())) {
        heroLines.unshift(hintPrefix[i]);
      }
    }
  }
  if (heroLines.length > 0) {
    blocks.push(heroLines.join('\n'));
  }

  if (contactHints && typeof contactHints === 'object') {
    const contactLines = [
      contactHints.email || '',
      contactHints.phone || '',
      contactHints.website || '',
      contactHints.githubUrl || '',
    ].filter(Boolean);
    if (contactLines.length > 0) {
      blocks.push(contactLines.join('\n'));
    }
  }

  for (const heading of SECTION_ORDER) {
    const lines = mergedSections[heading];
    if (Array.isArray(lines) && lines.length > 0) {
      blocks.push(`${heading}\n${lines.join('\n')}`);
    }
  }

  if (Array.isArray(extracted.extraScreenBlocks)) {
    const joinedSoFar = blocks.join('\n').toLowerCase();
    for (const block of extracted.extraScreenBlocks) {
      if (typeof block !== 'string') continue;
      const trimmed = block.trim();
      if (trimmed.length < 15) continue;
      const sample = trimmed.slice(0, 80).toLowerCase();
      if (!joinedSoFar.includes(sample)) {
        blocks.push(trimmed);
      }
    }
  }

  let bodyText = blocks.join('\n\n').trim();
  if (!bodyText && typeof extracted.text === 'string') {
    bodyText = extracted.text.trim();
  }

  const rawTitle = typeof extracted.rawTitle === 'string' ? extracted.rawTitle.trim() : '';
  const titleAlreadyIncluded =
    rawTitle && bodyText.slice(0, 240).toLowerCase().includes(rawTitle.toLowerCase());
  return `${rawTitle && !titleAlreadyIncluded ? `${rawTitle}\n` : ''}${bodyText}`
    .trim()
    .slice(0, MAX_CLIP_TEXT_CHARS);
}

async function deliverClipToStudio({
  appOrigin,
  text,
  sourceUrl,
  photoDataUrl,
  contactHints,
  heroHints,
}) {
  if (!isValidAppOrigin(appOrigin)) {
    throw new Error('AtelierCV URL must use https:// or http://localhost.');
  }
  if (typeof text !== 'string' || text.trim().length < 20) {
    throw new Error('Extracted LinkedIn text is too short.');
  }

  const cleanOrigin = new URL(appOrigin).origin;
  const targetUrl = `${cleanOrigin}/profile?linkedinClip=1`;
  const payload = {
    type: CLIP_PAYLOAD_TYPE,
    text,
    ...(typeof sourceUrl === 'string' && sourceUrl ? { sourceUrl } : {}),
    ...(typeof photoDataUrl === 'string' && photoDataUrl ? { photoDataUrl } : {}),
    ...(contactHints && typeof contactHints === 'object' ? { contactHints } : {}),
    ...(heroHints && typeof heroHints === 'object' ? { heroHints } : {}),
  };

  const existingTabs = await chrome.tabs.query({ url: toOriginMatchPattern(cleanOrigin) });
  let tab =
    existingTabs.find((t) => typeof t.url === 'string' && t.url.startsWith(`${cleanOrigin}/profile`)) ||
    null;
  if (tab && tab.id != null) {
    tab = await chrome.tabs.update(tab.id, { active: true });
    if (tab.windowId != null) {
      await chrome.windows.update(tab.windowId, { focused: true }).catch(() => {});
    }
  } else {
    tab = await chrome.tabs.create({ url: targetUrl, active: true });
  }

  if (!tab || tab.id == null) {
    throw new Error('Could not open AtelierCV tab.');
  }

  await setPendingForTab(tab.id, {
    appOrigin: cleanOrigin,
    payload,
    expiresAt: Date.now() + PENDING_TTL_MS,
  });

  const latestTab = await chrome.tabs.get(tab.id).catch(() => tab);
  if (
    latestTab &&
    latestTab.status === 'complete' &&
    latestTab.url &&
    latestTab.url.startsWith(`${cleanOrigin}/profile`)
  ) {
    await flushPendingForTab(tab.id, latestTab);
  }
}

async function handleDeepClipProfile({ appOrigin, extracted, deepMode }) {
  if (!extracted || typeof extracted !== 'object') {
    throw new Error('Missing extracted LinkedIn profile payload.');
  }
  const mergedSections = { ...(extracted.sectionsByHeading || {}) };
  let contactHints =
    extracted.inlineContact && typeof extracted.inlineContact === 'object'
      ? extracted.inlineContact
      : undefined;
  let photoDataUrl;

  if (deepMode) {
    const rawTargets = (Array.isArray(extracted.detailTargets) ? extracted.detailTargets : []).filter(
      (t) => t && isValidLinkedInDetailUrl(t.url),
    );
    const fallbackTargets = (
      Array.isArray(extracted.coreFallbackTargets) ? extracted.coreFallbackTargets : []
    ).filter((t) => t && isValidLinkedInDetailUrl(t.url));
    const targets = [...rawTargets];
    const targetHeadings = new Set(targets.map((t) => t.heading));
    for (const fb of fallbackTargets) {
      if (targetHeadings.has(fb.heading)) continue;
      const existing = mergedSections[fb.heading];
      if (!Array.isArray(existing) || existing.length < 4) {
        targets.push(fb);
        targetHeadings.add(fb.heading);
      }
    }
    const cappedTargets = targets.slice(0, 11);
    const hasInlineContact = Boolean(
      contactHints &&
        (contactHints.email || contactHints.phone || contactHints.website || contactHints.githubUrl),
    );
    const safeContactUrl =
      typeof extracted.contactInfoUrl === 'string' &&
      isValidLinkedInDetailUrl(extracted.contactInfoUrl)
        ? extracted.contactInfoUrl
        : null;
    const needBgContact = !hasInlineContact && Boolean(safeContactUrl);
    const totalSteps = (needBgContact ? 1 : 0) + cappedTargets.length + 1;
    let completed = 0;

    const photoPromise = fetchPhotoAsDataUrl(extracted.photoSrcUrl);
    const startUrl = needBgContact ? safeContactUrl : cappedTargets[0]?.url;

    if (startUrl) {
      const bgTab = await chrome.tabs.create({ url: startUrl, active: false });
      try {
        if (bgTab && bgTab.id != null) {
          if (needBgContact) {
            emitProgress('Reading Contact Info & links...', completed, totalSteps);
            await waitForTabComplete(bgTab.id, 10_000);
            const res = await chrome.scripting
              .executeScript({ target: { tabId: bgTab.id }, files: ['extract-detail.js'] })
              .catch(() => null);
            const detailRes = res && res[0] ? res[0].result : null;
            if (detailRes?.ok && detailRes.contact) {
              contactHints = detailRes.contact;
            }
            completed += 1;
          }

          for (let i = 0; i < cappedTargets.length; i += 1) {
            const target = cappedTargets[i];
            emitProgress(
              `Reading ${target.heading} (${i + 1}/${cappedTargets.length})...`,
              completed,
              totalSteps,
            );
            const detailRes =
              i === 0 && !needBgContact
                ? await waitForTabComplete(bgTab.id, 10_000).then(async () => {
                    await new Promise((resolve) => setTimeout(resolve, 400));
                    const r = await chrome.scripting
                      .executeScript({ target: { tabId: bgTab.id }, files: ['extract-detail.js'] })
                      .catch(() => null);
                    return r && r[0] ? r[0].result : null;
                  })
                : await navigateAndExtractDetail(bgTab.id, target.url);
            if (detailRes?.ok && Array.isArray(detailRes.lines) && detailRes.lines.length > 0) {
              const incomingLen = detailRes.lines.join('\n').length;
              const existingLen = Array.isArray(mergedSections[target.heading])
                ? mergedSections[target.heading].join('\n').length
                : 0;
              if (incomingLen >= existingLen) {
                mergedSections[target.heading] = detailRes.lines;
              }
            }
            completed += 1;
          }
        }
      } finally {
        if (bgTab && bgTab.id != null) {
          await chrome.tabs.remove(bgTab.id).catch(() => {});
        }
      }
    }

    photoDataUrl = await photoPromise;
    const summaryParts = [
      ...(contactHints?.email ? ['Email'] : []),
      ...(photoDataUrl ? ['Photo'] : []),
      ...Object.keys(mergedSections),
    ].slice(0, 6);
    emitProgress(
      `Captured: ${summaryParts.join(', ') || 'Profile'}. Opening AtelierCV...`,
      totalSteps,
      totalSteps,
    );
  } else {
    photoDataUrl = await fetchPhotoAsDataUrl(extracted.photoSrcUrl);
  }

  const finalText = buildFinalClipText(extracted, mergedSections, contactHints) || extracted.text;
  await deliverClipToStudio({
    appOrigin,
    text: finalText,
    sourceUrl: (contactHints && contactHints.linkedinUrl) || extracted.sourceUrl,
    photoDataUrl,
    contactHints,
    heroHints: extracted.heroHints,
  });
}

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (
    changeInfo.status !== 'complete' &&
    !(typeof changeInfo.url === 'string' && tab?.status === 'complete')
  ) {
    return;
  }
  void flushPendingForTab(tabId, tab);
});

chrome.tabs.onRemoved.addListener((tabId) => {
  void removePendingForTab(tabId);
});

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (!msg || sender.id !== chrome.runtime.id || sender.tab) return false;
  if (msg.type === 'DEEP_CLIP_PROFILE') {
    handleDeepClipProfile(msg)
      .then(() => sendResponse({ ok: true }))
      .catch((err) =>
        sendResponse({ ok: false, error: (err && err.message) || 'Deep Capture failed.' }),
      );
    return true;
  }
  if (msg.type === 'DELIVER_CLIP') {
    deliverClipToStudio(msg)
      .then(() => sendResponse({ ok: true }))
      .catch((err) =>
        sendResponse({ ok: false, error: (err && err.message) || 'Failed to deliver clip.' }),
      );
    return true;
  }
  return false;
});
