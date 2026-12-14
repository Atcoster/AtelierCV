(function () {
  const SHOTS = {
    dashboard: {
      light: './screenshots/dashboard-light.png',
      dark: './screenshots/dashboard-dark.png',
      alt: 'AtelierCV studio dashboard with Recharts analytics and pipeline overview',
      caption: 'Studio Dashboard with Recharts 3 analytics — switches automatically with the Light / Dark theme.',
      mobile: false,
    },
    editor: {
      light: './screenshots/editor-dark.png',
      dark: './screenshots/editor-dark.png',
      alt: 'AtelierCV live split-screen CV editor with real-time print preview',
      caption: 'Split-screen CV Editor with live A4/Letter rendering, section toggles, and instant PDF/DOCX export.',
      mobile: false,
    },
    templates: {
      light: './screenshots/templates-light.png',
      dark: './screenshots/templates-light.png',
      alt: 'AtelierCV 51-template gallery showing real scaled CV previews',
      caption: '51 built-in CV templates plus a visual layout cloner that extracts styles from uploaded images.',
      mobile: false,
    },
    mobile: {
      light: './screenshots/editor-mobile.png',
      dark: './screenshots/editor-mobile.png',
      alt: 'AtelierCV responsive mobile studio view at 390px viewport',
      caption: 'Responsive mobile-first layout with 44px touch targets and zero horizontal overflow.',
      mobile: true,
    },
  };

  let activeShot = 'dashboard';
  const root = document.documentElement;
  const themeBtn = document.getElementById('theme-toggle');
  const shotImg = document.getElementById('showcase-img');
  const shotFrame = document.getElementById('panel-showcase');
  const shotCaption = document.getElementById('showcase-caption');
  const copyStatus = document.getElementById('copy-status');

  function currentTheme() {
    return root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  }

  function renderShot(key) {
    activeShot = SHOTS[key] ? key : 'dashboard';
    const shot = SHOTS[activeShot];
    const src = currentTheme() === 'dark' ? shot.dark : shot.light;
    if (shotImg) {
      shotImg.src = src;
      shotImg.alt = shot.alt;
    }
    if (shotCaption) shotCaption.textContent = shot.caption;
    if (shotFrame) shotFrame.classList.toggle('is-mobile', shot.mobile);
  }

  function syncThemeButton() {
    if (!themeBtn) return;
    const dark = currentTheme() === 'dark';
    themeBtn.setAttribute('aria-pressed', String(dark));
    themeBtn.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
  }

  if (themeBtn) {
    syncThemeButton();
    themeBtn.addEventListener('click', function () {
      const nextDark = currentTheme() !== 'dark';
      if (nextDark) root.setAttribute('data-theme', 'dark');
      else root.removeAttribute('data-theme');
      try {
        localStorage.setItem('atelier-site-theme', nextDark ? 'dark' : 'light');
      } catch {}
      syncThemeButton();
      renderShot(activeShot);
    });
  }

  document.querySelectorAll('[role="tablist"]').forEach(function (tablist) {
    const tabs = Array.from(tablist.querySelectorAll('[role="tab"]'));
    const kind = tablist.getAttribute('data-tabs');

    function activateTab(tab) {
      tabs.forEach(function (btn) {
        const selected = btn === tab;
        btn.setAttribute('aria-selected', String(selected));
        btn.tabIndex = selected ? 0 : -1;
        if (kind === 'run') {
          const panel = document.getElementById(btn.getAttribute('aria-controls') || '');
          if (panel) panel.hidden = !selected;
        }
      });
      if (kind === 'showcase') {
        if (shotFrame) shotFrame.setAttribute('aria-labelledby', tab.id);
        renderShot(tab.getAttribute('data-shot') || 'dashboard');
      }
    }

    tabs.forEach(function (tab, idx) {
      tab.tabIndex = tab.getAttribute('aria-selected') === 'true' ? 0 : -1;
      tab.addEventListener('click', function () { activateTab(tab); });
      tab.addEventListener('keydown', function (event) {
        let nextIdx = -1;
        if (event.key === 'ArrowRight') nextIdx = (idx + 1) % tabs.length;
        else if (event.key === 'ArrowLeft') nextIdx = (idx - 1 + tabs.length) % tabs.length;
        else if (event.key === 'Home') nextIdx = 0;
        else if (event.key === 'End') nextIdx = tabs.length - 1;
        if (nextIdx >= 0) {
          event.preventDefault();
          activateTab(tabs[nextIdx]);
          tabs[nextIdx].focus();
        }
      });
    });
  });

  document.querySelectorAll('.copy-btn').forEach(function (btn) {
    btn.addEventListener('click', async function () {
      const target = document.getElementById(btn.getAttribute('data-copy-target') || '');
      if (!target || !navigator.clipboard) return;
      try {
        await navigator.clipboard.writeText(target.textContent || '');
        const original = btn.textContent;
        btn.textContent = 'Copied';
        if (copyStatus) copyStatus.textContent = 'Command copied to clipboard.';
        setTimeout(function () { btn.textContent = original || 'Copy'; }, 1600);
      } catch {}
    });
  });

  function detectVisitorOs() {
    const ua = navigator.userAgent.toLowerCase();
    if (ua.includes('win')) return 'windows';
    if (ua.includes('mac')) return 'macos';
    if (ua.includes('linux')) return 'linux';
    return '';
  }

  async function hydrateLatestRelease() {
    const osKey = detectVisitorOs();
    if (osKey) {
      const card = document.querySelector(`.os-card[data-os="${osKey}"]`);
      if (card) card.classList.add('is-recommended');
    }

    try {
      const res = await fetch('https://api.github.com/repos/Atcoster/AtelierCV/releases/latest', {
        headers: { Accept: 'application/vnd.github+json' },
      });
      if (!res.ok) return;
      const data = await res.json();
      const tag = typeof data.tag_name === 'string' ? data.tag_name : 'v0.9.0';
      const badge = document.getElementById('release-badge');
      const desktopVer = document.getElementById('desktop-version');
      const allLink = document.getElementById('all-releases-link');
      if (badge) badge.textContent = tag;
      if (desktopVer) desktopVer.textContent = `(${tag})`;
      if (allLink && typeof data.html_url === 'string') allLink.href = data.html_url;

      const assets = Array.isArray(data.assets) ? data.assets : [];
      const pick = function (re) {
        return assets.find(function (a) { return a && typeof a.name === 'string' && re.test(a.name); });
      };
      const map = [
        { os: 'win', asset: pick(/\.exe$/i), cta: 'Download .exe' },
        { os: 'mac', asset: pick(/\.dmg$/i) || pick(/-mac.*\.zip$/i), cta: 'Download .dmg' },
        { os: 'linux', asset: pick(/\.AppImage$/i) || pick(/\.deb$/i), cta: 'Download Linux' },
      ];
      let attachedCount = 0;
      map.forEach(function (entry) {
        const linkEl = document.getElementById(`dl-${entry.os}`);
        const fileEl = document.getElementById(`file-${entry.os}`);
        if (entry.asset && entry.asset.browser_download_url) {
          attachedCount += 1;
          if (linkEl) {
            linkEl.href = entry.asset.browser_download_url;
            linkEl.textContent = entry.cta;
          }
          if (fileEl) fileEl.textContent = entry.asset.name;
        } else if (linkEl && typeof data.html_url === 'string') {
          linkEl.href = data.html_url;
        }
      });

      const status = document.getElementById('desktop-status');
      if (status) {
        status.textContent = attachedCount > 0
          ? `Latest release ${tag} installers are ready from GitHub Releases.`
          : `Release ${tag} is live; desktop installers will appear here once attached on GitHub Releases.`;
      }
    } catch {}
  }

  renderShot('dashboard');
  hydrateLatestRelease();
})();
