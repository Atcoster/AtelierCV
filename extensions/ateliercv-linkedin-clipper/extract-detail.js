(async () => {
  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const path = window.location.pathname.toLowerCase();

  const SKIP_TAGS = new Set([
    'ASIDE',
    'NAV',
    'FOOTER',
    'SCRIPT',
    'STYLE',
    'NOSCRIPT',
    'SVG',
    'IMG',
    'VIDEO',
    'AUDIO',
    'IFRAME',
  ]);

  const BLOCK_TAGS = new Set([
    'DIV',
    'P',
    'LI',
    'UL',
    'OL',
    'H1',
    'H2',
    'H3',
    'H4',
    'H5',
    'H6',
    'SECTION',
    'ARTICLE',
    'HEADER',
    'TR',
    'DT',
    'DD',
    'BLOCKQUOTE',
    'PRE',
  ]);

  const SKIP_SELECTOR = [
    '.visually-hidden',
    '.sr-only',
    '.a11y-text',
    '.pvs-navigation__text',
    '.inline-show-more-text__button',
    '[data-testid="expandable-text-button"]',
    'button.artdeco-button',
    '[data-view-name="profile-card-cta"]',
  ].join(',');

  const EXPAND_TEXT_RE =
    /^(?:[….]{0,3}\s*)?(?:see more|show more|more|mostrar más|ver más|más|mehr anzeigen|voir plus|meer weergeven)$/i;
  const LOAD_MORE_RE =
    /^(?:show more results|load more|mostrar más resultados|mehr ergebnisse anzeigen|afficher plus de résultats|meer resultaten weergeven)$/i;
  const TRAILING_TRUNCATION_RE =
    /\s*(?:…|\.\.\.)\s*(?:see\s+more|show\s+more|more|ver\s+más|mostrar\s+más|más|mehr\s+anzeigen|voir\s+plus|meer\s+weergeven)\s*$/i;
  const DETAIL_CHROME_RE =
    /^(?:all|todos|todas|alle|tous|alles|back|volver|zurück|retour|terug|experience|education|skills|certifications|licenses?\s*(?:&|and)\s*certifications?|languages|projects|volunteering(?:\s+experience)?|recommendations|honors?\s*(?:&|and)\s*awards?|publications|courses|industry knowledge|tools & technologies|conocimientos del sector|branchenwissen)$/i;
  const EMPTY_DETAIL_RE =
    /(?:nothing to see for now|no hay nada que ver por ahora|hier gibt es im moment nichts zu sehen|rien à voir pour le moment|er is momenteel niets te zien)/i;

  function isVisuallyHiddenByCss(el) {
    try {
      const cs = window.getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden' || cs.opacity === '0') return true;
      if (cs.clip === 'rect(0px, 0px, 0px, 0px)' || cs.clipPath === 'inset(50%)') return true;
      const smallBox =
        (cs.width === '1px' || cs.width === '0px') &&
        (cs.height === '1px' || cs.height === '0px') &&
        cs.overflow === 'hidden';
      if (smallBox) return true;
    } catch {
      // Ignore computed-style errors on detached nodes
    }
    return false;
  }

  function shouldSkip(el) {
    if (!el || el.nodeType !== 1) return false;
    if (SKIP_TAGS.has(el.tagName)) return true;
    if (el.hasAttribute('hidden')) return true;
    if (
      el.classList &&
      (el.classList.contains('visually-hidden') ||
        el.classList.contains('sr-only') ||
        el.classList.contains('a11y-text'))
    ) {
      return true;
    }
    if (el.matches && el.matches(SKIP_SELECTOR)) return true;
    if (el.style && (el.style.display === 'none' || el.style.visibility === 'hidden')) return true;
    return isVisuallyHiddenByCss(el);
  }

  function extractCleanLines(rootEl) {
    const lines = [];
    const seenNearby = new Set();
    let current = '';

    const flush = () => {
      const normalized = current
        .replace(/[ \t\u00a0]+/g, ' ')
        .replace(TRAILING_TRUNCATION_RE, '')
        .trim();
      current = '';
      if (!normalized || EXPAND_TEXT_RE.test(normalized) || LOAD_MORE_RE.test(normalized)) return;
      if (lines[lines.length - 1] !== normalized) {
        if (normalized.length > 90 && seenNearby.has(normalized.toLowerCase())) return;
        lines.push(normalized);
        if (normalized.length > 90) seenNearby.add(normalized.toLowerCase());
      }
    };

    const walk = (node) => {
      if (!node) return;
      if (node.nodeType === 3) {
        const text = (node.nodeValue || '').replace(/[\r\n\t]+/g, ' ');
        if (text) current += text;
        return;
      }
      if (node.nodeType !== 1 || shouldSkip(node)) return;
      if (node.tagName === 'BR') {
        flush();
        return;
      }
      const isBlock = BLOCK_TAGS.has(node.tagName);
      if (isBlock) flush();
      for (const child of Array.from(node.childNodes || [])) {
        walk(child);
      }
      if (isBlock) flush();
    };

    walk(rootEl);
    flush();
    return lines;
  }

  function clickExpandAndLoadMore(rootEl, clickedSet) {
    let clicked = false;
    const candidates = Array.from(
      rootEl.querySelectorAll(
        '.inline-show-more-text__button, button.lt-line-clamp__more, [data-testid="expandable-text-button"], button, [role="button"]',
      ),
    );
    for (const btn of candidates) {
      if (!(btn instanceof HTMLElement) || clickedSet.has(btn)) continue;
      if (btn.closest('nav, aside, footer, header')) continue;
      if (btn.tagName === 'A' || btn.closest('a[href]')) continue;
      if (btn.getAttribute('aria-haspopup') === 'true') continue;
      const label = (btn.innerText || btn.textContent || '').trim();
      const explicit =
        btn.classList.contains('inline-show-more-text__button') ||
        btn.classList.contains('lt-line-clamp__more') ||
        btn.getAttribute('data-testid') === 'expandable-text-button';
      if (!explicit && !EXPAND_TEXT_RE.test(label) && !LOAD_MORE_RE.test(label)) continue;

      if (/^(?:more|más)$/i.test(label) && !explicit) {
        const parentText = (btn.parentElement?.innerText || '').trim();
        if (!parentText.includes('…') && !parentText.includes('...')) continue;
      }

      clickedSet.add(btn);
      btn.click();
      clicked = true;
    }
    return clicked;
  }

  function hIsGithub(host) {
    return host.endsWith('.github.com');
  }

  if (path.includes('/overlay/contact-info')) {
    const started = Date.now();
    let modal = null;
    while (Date.now() - started < 5500) {
      modal =
        document.querySelector('.pv-contact-info') ||
        document.querySelector('[role="dialog"] .artdeco-modal__content') ||
        document.querySelector('[role="dialog"]') ||
        document.querySelector('dialog[open]') ||
        document.querySelector('[aria-modal="true"]');
      if (
        modal &&
        (modal.querySelector('a[href^="mailto:"], a[href*="linkedin.com/in/"]') ||
          (modal.innerText || modal.textContent || '').trim().length >= 40)
      ) {
        break;
      }
      await sleep(200);
    }
    if (!modal) {
      return { ok: false, mode: 'contact', contact: {} };
    }

    const emailLink = modal.querySelector('a[href^="mailto:"]');
    let email = emailLink
      ? (emailLink.getAttribute('href') || '').replace(/^mailto:/i, '').trim()
      : '';
    const rawModalText = modal.innerText || modal.textContent || '';
    if (!email) {
      const emailMatch = rawModalText.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
      if (emailMatch) email = emailMatch[0].trim();
    }

    let phone = '';
    const phoneSec = modal.querySelector('.ci-phone, section[class*="phone"]');
    if (phoneSec) {
      const lines = extractCleanLines(phoneSec);
      const numLine = lines.find((l) => /\+?\d[\d\s().-]{6,}\d/.test(l));
      if (numLine) {
        phone = numLine
          .replace(/\s*\((?:mobile|work|home|móvil|trabajo|mobiel|privat)\)\s*/gi, '')
          .trim();
      }
    } else {
      const phoneMatch = rawModalText.match(
        /(?:Phone|Teléfono|Telefon|Téléphone|Telefoon)[\s\S]{0,60}?(\+?\d[\d\s().-]{6,}\d)/i,
      );
      if (phoneMatch && phoneMatch[1]) phone = phoneMatch[1].trim();
    }

    let website = '';
    let githubUrl = '';
    let linkedinUrl = '';
    const links = [];
    const seenUrls = new Set();

    for (const anchor of Array.from(modal.querySelectorAll('a[href]'))) {
      const href = (anchor.href || anchor.getAttribute('href') || '').trim();
      if (!/^https?:\/\//i.test(href)) continue;
      let parsed;
      try {
        parsed = new URL(href);
      } catch {
        continue;
      }
      const host = parsed.hostname.toLowerCase();
      if (host === 'linkedin.com' || host.endsWith('.linkedin.com')) {
        if (/^\/in\/[^/?#]+/i.test(parsed.pathname) && !linkedinUrl) {
          linkedinUrl = `${parsed.origin}${parsed.pathname}`;
        }
        continue;
      }
      const cleanHref = parsed.toString();
      if (seenUrls.has(cleanHref)) continue;
      seenUrls.add(cleanHref);

      if (host === 'github.com' || hIsGithub(host)) {
        if (!githubUrl) githubUrl = cleanHref;
        continue;
      }
      if (!website) {
        website = cleanHref;
      } else {
        const label = (anchor.textContent || '').trim().slice(0, 40) || host.replace(/^www\./, '');
        links.push({ label, url: cleanHref });
      }
    }

    return {
      ok: true,
      mode: 'contact',
      contact: {
        email,
        phone,
        website,
        githubUrl,
        linkedinUrl,
        links: links.slice(0, 8),
      },
    };
  }

  // Detail section mode (/details/<section>/): supports both classic <li> and 2026 SDUI div-based lists
  const started = Date.now();
  let mainEl = null;
  let sawItems = false;
  while (Date.now() - started < 6500) {
    mainEl = document.querySelector('main') || document.body;
    if (mainEl) {
      const hasLoader = Boolean(
        mainEl.querySelector('.artdeco-loader, [aria-busy="true"], .artdeco-skeleton'),
      );
      const items = Array.from(
        mainEl.querySelectorAll(
          'li.pvs-list__paged-list-item, [data-view-name="profile-component-entity"], [role="listitem"], section li, main ul > li, [componentkey]',
        ),
      );
      if (!hasLoader && items.some((li) => (li.innerText || li.textContent || '').trim().length >= 3)) {
        sawItems = true;
        break;
      }
      if (!hasLoader) {
        const nonChrome = extractCleanLines(mainEl).filter((l) => !DETAIL_CHROME_RE.test(l));
        if (EMPTY_DETAIL_RE.test(mainEl.innerText || '') && nonChrome.length <= 2) {
          return { ok: false, mode: 'detail', lines: [] };
        }
        if (nonChrome.length >= 3) {
          sawItems = true;
          break;
        }
      }
    }
    await sleep(200);
  }
  if (!mainEl || !sawItems) {
    return { ok: false, mode: 'detail', lines: [] };
  }

  await sleep(250);
  const clickedSet = new WeakSet();
  let detailCursorY = 0;
  for (let step = 0; step < 10; step += 1) {
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    detailCursorY = Math.min(maxScroll, detailCursorY + Math.max(480, Math.floor(window.innerHeight * 0.85)));
    window.scrollTo({ top: detailCursorY, behavior: 'instant' });
    await sleep(220);
    const didExpandOrLoad = clickExpandAndLoadMore(mainEl, clickedSet);
    if (didExpandOrLoad) await sleep(220);
    const updatedMax = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    if (detailCursorY >= updatedMax - 20 && !didExpandOrLoad) break;
  }

  if (clickExpandAndLoadMore(mainEl, clickedSet)) {
    await sleep(200);
  }

  let lines = extractCleanLines(mainEl).filter((l) => !EMPTY_DETAIL_RE.test(l));
  while (lines.length > 0 && DETAIL_CHROME_RE.test(lines[0])) {
    lines = lines.slice(1);
  }

  return {
    ok: lines.length > 0,
    mode: 'detail',
    lines,
  };
})();
