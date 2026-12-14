(function () {
  const root = document.documentElement;
  const byId = function (id) { return document.getElementById(id); };
  const themeBtn = byId('theme-toggle');
  const menuBtn = byId('menu-toggle');
  const mobileNav = byId('mobile-nav');
  const tabActivators = new Map();
  let activeShotTab = byId('tab-dashboard');
  const isDark = function () { return root.getAttribute('data-theme') === 'dark'; };

  function syncImages() {
    const dark = isDark();
    const heroImg = byId('hero-img');
    const shotImg = byId('preview-img');
    if (heroImg) heroImg.src = dark ? './screenshots/dashboard-dark.png' : './screenshots/dashboard-light.png';
    if (!activeShotTab || !shotImg) return;
    const size = (activeShotTab.dataset.size || '1440x1060').split('x');
    shotImg.src = dark ? activeShotTab.dataset.dark : activeShotTab.dataset.light;
    shotImg.width = Number(size[0]) || 1440;
    shotImg.height = Number(size[1]) || 1060;
    shotImg.alt = activeShotTab.dataset.alt || '';
    if (byId('preview-caption')) byId('preview-caption').textContent = activeShotTab.dataset.caption || '';
    if (byId('preview-theme')) byId('preview-theme').textContent = activeShotTab.dataset.themeNote || '';
  }

  function syncThemeButton() {
    if (!themeBtn) return;
    const dark = isDark();
    themeBtn.setAttribute('aria-pressed', String(dark));
    themeBtn.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
  }

  if (themeBtn) {
    syncThemeButton();
    themeBtn.addEventListener('click', function () {
      const nextDark = !isDark();
      if (nextDark) root.setAttribute('data-theme', 'dark');
      else root.removeAttribute('data-theme');
      try { localStorage.setItem('atelier-site-theme', nextDark ? 'dark' : 'light'); } catch {}
      syncThemeButton();
      syncImages();
    });
  }

  function setMenuOpen(open, restoreFocus) {
    if (!menuBtn || !mobileNav) return;
    mobileNav.hidden = !open;
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    if (!open && restoreFocus) menuBtn.focus();
  }

  if (menuBtn && mobileNav) {
    menuBtn.addEventListener('click', function () { setMenuOpen(mobileNav.hidden, false); });
    mobileNav.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () { setMenuOpen(false, false); });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !mobileNav.hidden) setMenuOpen(false, true);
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
        if (kind === 'run' && byId(btn.getAttribute('aria-controls') || '')) {
          byId(btn.getAttribute('aria-controls') || '').hidden = !selected;
        }
      });
      if (kind === 'preview') {
        activeShotTab = tab;
        if (byId('panel-preview')) byId('panel-preview').setAttribute('aria-labelledby', tab.id);
        syncImages();
      }
    }
    tabs.forEach(function (tab, idx) {
      if (tab.id) tabActivators.set(tab.id, function () { activateTab(tab); });
      tab.tabIndex = tab.getAttribute('aria-selected') === 'true' ? 0 : -1;
      tab.addEventListener('click', function () { activateTab(tab); });
      tab.addEventListener('keydown', function (e) {
        const map = { ArrowRight: (idx + 1) % tabs.length, ArrowLeft: (idx - 1 + tabs.length) % tabs.length, Home: 0, End: tabs.length - 1 };
        if (!(e.key in map)) return;
        e.preventDefault();
        const next = tabs[map[e.key]];
        activateTab(next);
        next.focus();
      });
    });
  });

  function openRunTab(tabId) {
    const activate = tabActivators.get(tabId);
    const tab = byId(tabId);
    const runSection = byId('run');
    if (activate) activate();
    if (runSection) runSection.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    if (tab) tab.focus({ preventScroll: true });
  }

  document.querySelectorAll('[data-activate-tab]').forEach(function (trigger) {
    trigger.addEventListener('click', function (e) {
      e.preventDefault();
      openRunTab(trigger.getAttribute('data-activate-tab'));
    });
  });
  if (window.location.hash === '#run-desktop') openRunTab('tab-desktop');
  window.addEventListener('hashchange', function () { if (window.location.hash === '#run-desktop') openRunTab('tab-desktop'); });

  document.querySelectorAll('.copy-btn').forEach(function (btn) {
    btn.addEventListener('click', async function () {
      const target = byId(btn.getAttribute('data-copy-target') || '');
      const original = btn.textContent || 'Copy';
      const copyStatus = byId('copy-status');
      try {
        if (!target || !navigator.clipboard || !navigator.clipboard.writeText) throw new Error('no-clipboard');
        await navigator.clipboard.writeText(target.textContent || '');
        btn.textContent = 'Copied';
        if (copyStatus) copyStatus.textContent = 'Command copied to clipboard.';
      } catch {
        btn.textContent = 'Copy failed';
        if (copyStatus) copyStatus.textContent = 'Clipboard unavailable. Copy the command manually.';
      }
      setTimeout(function () { btn.textContent = original; }, 1600);
    });
  });

  async function hydrateLatestRelease() {
    const ua = ((navigator.userAgentData && navigator.userAgentData.platform) || navigator.userAgent || '').toLowerCase();
    const osKey = ua.includes('win') ? 'windows' : ua.includes('mac') ? 'macos' : ua.includes('linux') ? 'linux' : '';
    const card = osKey ? document.querySelector(`.os-card[data-os="${osKey}"]`) : null;
    if (card) {
      card.classList.add('is-recommended');
      if (card.querySelector('.os-badge')) card.querySelector('.os-badge').hidden = false;
    }
    const status = byId('desktop-status');
    const controller = new AbortController();
    const timer = setTimeout(function () { controller.abort(); }, 6000);
    try {
      const res = await fetch('https://api.github.com/repos/Atcoster/AtelierCV/releases/latest', {
        headers: { Accept: 'application/vnd.github+json' },
        signal: controller.signal,
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const tag = typeof data.tag_name === 'string' ? data.tag_name : '';
      if (byId('desktop-version') && tag) byId('desktop-version').textContent = tag;
      if (byId('all-releases-link') && typeof data.html_url === 'string') byId('all-releases-link').href = data.html_url;
      const assets = Array.isArray(data.assets) ? data.assets : [];
      const pick = function (re) { return assets.find(function (a) { return a && typeof a.name === 'string' && re.test(a.name); }); };
      let attached = 0;
      const winAsset = pick(/Setup.*\.exe$/i) || pick(/\.exe$/i);
      const macAsset = pick(/\.dmg$/i) || pick(/-mac.*\.zip$/i);
      const linuxAsset = pick(/\.AppImage$/i) || pick(/\.deb$/i);
      const entries = [
        {
          os: 'win',
          asset: winAsset,
          cta: winAsset && /Portable/i.test(winAsset.name) ? 'Download Portable (.exe)' : 'Download .exe',
        },
        {
          os: 'mac',
          asset: macAsset,
          cta: macAsset && /\.zip$/i.test(macAsset.name) ? 'Download .zip' : 'Download .dmg',
        },
        {
          os: 'linux',
          asset: linuxAsset,
          cta: linuxAsset && /\.deb$/i.test(linuxAsset.name) ? 'Download .deb' : 'Download .AppImage',
        },
      ];
      entries.forEach(function (entry) {
        const linkEl = byId(`dl-${entry.os}`);
        const fileEl = byId(`file-${entry.os}`);
        if (entry.asset && entry.asset.browser_download_url) {
          attached += 1;
          if (linkEl) { linkEl.href = entry.asset.browser_download_url; linkEl.textContent = entry.cta; }
          if (fileEl) fileEl.textContent = entry.asset.name;
        } else {
          if (linkEl && typeof data.html_url === 'string') {
            linkEl.href = data.html_url;
            linkEl.textContent = 'View releases';
          }
          if (fileEl) {
            fileEl.textContent = `Installer not attached to ${tag || 'latest release'} yet.`;
          }
        }
      });
      if (status) {
        if (attached === entries.length) {
          status.textContent = `Latest release ${tag} installers are available from GitHub Releases.`;
        } else if (attached > 0) {
          status.textContent = `Release ${tag} has ${attached} of ${entries.length} OS installers attached on GitHub Releases.`;
        } else {
          status.textContent = `No desktop installers are attached to ${tag || 'the latest release'} yet. Use GitHub Codespaces, Docker, or check All releases.`;
        }
      }
    } catch {
      if (status) status.textContent = 'Could not load release assets from GitHub right now. Open All releases to download.';
    } finally {
      clearTimeout(timer);
    }
  }

  syncImages();
  hydrateLatestRelease();
})();
