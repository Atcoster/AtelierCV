const STORAGE_KEY_URL = 'studioUrl';
const STORAGE_KEY_DEEP = 'deepCaptureMode';
const btn = document.getElementById('send-btn');
const input = document.getElementById('studio-url');
const deepCheckbox = document.getElementById('deep-mode');
const statusEl = document.getElementById('status');
const progressWrap = document.getElementById('progress-wrap');
const progressBar = document.getElementById('progress-bar');
const extVerEl = document.getElementById('ext-ver');

if (extVerEl && chrome.runtime?.getManifest) {
  const manifestVersion = chrome.runtime.getManifest()?.version;
  if (manifestVersion) extVerEl.textContent = `v${manifestVersion}`;
}

function setStatus(message, isError = false) {
  statusEl.textContent = message;
  statusEl.className = isError ? 'err' : '';
}

function setProgress(ratio) {
  progressWrap.classList.add('active');
  const clamped = Math.max(0.08, Math.min(1, ratio));
  progressBar.style.transform = `scaleX(${clamped})`;
}

function normalizeOrigin(raw) {
  const parsed = new URL(raw.trim());
  const isLoopback =
    parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Use http://localhost:3000 or https://...');
  }
  if (parsed.protocol === 'http:' && !isLoopback) {
    throw new Error('HTTP is only allowed for localhost / 127.0.0.1.');
  }
  return parsed.origin;
}

function toOriginMatchPattern(rawOrigin) {
  const parsed = new URL(rawOrigin);
  return `${parsed.protocol}//${parsed.hostname}/*`;
}

if (chrome.storage?.local) {
  chrome.storage.local.get([STORAGE_KEY_URL, STORAGE_KEY_DEEP], (stored) => {
    if (stored && typeof stored[STORAGE_KEY_URL] === 'string' && stored[STORAGE_KEY_URL]) {
      input.value = stored[STORAGE_KEY_URL];
    }
    if (stored && typeof stored[STORAGE_KEY_DEEP] === 'boolean' && deepCheckbox) {
      deepCheckbox.checked = stored[STORAGE_KEY_DEEP];
    }
  });
}

if (deepCheckbox && chrome.storage?.local) {
  deepCheckbox.addEventListener('change', () => {
    chrome.storage.local.set({ [STORAGE_KEY_DEEP]: Boolean(deepCheckbox.checked) });
  });
}

chrome.runtime.onMessage.addListener((msg) => {
  if (!msg || msg.type !== 'CLIP_PROGRESS') return;
  if (typeof msg.message === 'string') setStatus(msg.message);
  if (typeof msg.done === 'number' && typeof msg.total === 'number' && msg.total > 0) {
    setProgress(msg.done / msg.total);
  }
});

btn.addEventListener('click', async () => {
  let appOrigin;
  try {
    appOrigin = normalizeOrigin(input.value);
  } catch (err) {
    setStatus(err.message || 'Invalid URL.', true);
    return;
  }

  const deepMode = Boolean(deepCheckbox?.checked);
  btn.disabled = true;
  setProgress(0.08);

  try {
    // Request host permissions on click (prompts on Firefox MV3 or custom HTTPS origins).
    const requiredOrigins = Array.from(
      new Set([
        toOriginMatchPattern(appOrigin),
        ...(deepMode ? ['https://*.linkedin.com/*', 'https://media.licdn.com/*'] : []),
      ]),
    );
    if (chrome.permissions?.request) {
      const alreadyGranted = chrome.permissions.contains
        ? await chrome.permissions.contains({ origins: requiredOrigins }).catch(() => false)
        : !appOrigin.startsWith('https://');
      if (!alreadyGranted) {
        const granted = await chrome.permissions.request({ origins: requiredOrigins });
        if (!granted) {
          throw new Error(`Permission denied for ${appOrigin} or LinkedIn.`);
        }
      }
    }

    if (chrome.storage?.local) {
      chrome.storage.local.set({
        [STORAGE_KEY_URL]: appOrigin,
        [STORAGE_KEY_DEEP]: deepMode,
      });
    }

    setStatus(deepMode ? 'Scrolling & expanding profile...' : 'Reading active LinkedIn tab...');
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab || !tab.id) throw new Error('No active browser tab found.');

    const results = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ['extract.js'],
    });
    const extracted = results && results[0] && results[0].result;
    if (!extracted || !extracted.ok) {
      throw new Error((extracted && extracted.error) || 'Could not extract LinkedIn profile.');
    }

    setProgress(0.2);
    setStatus(
      deepMode ? 'Starting Deep Capture (Contact + sub-pages)...' : 'Opening AtelierCV...',
    );

    const res = await chrome.runtime.sendMessage({
      type: 'DEEP_CLIP_PROFILE',
      appOrigin,
      extracted,
      deepMode,
    });
    if (!res || !res.ok) {
      throw new Error((res && res.error) || 'Could not deliver profile to AtelierCV.');
    }

    setProgress(1);
    setStatus('Sent! Opening AtelierCV...');
  } catch (err) {
    progressWrap.classList.remove('active');
    setStatus((err && err.message) || 'Failed to clip profile.', true);
    btn.disabled = false;
  }
});
