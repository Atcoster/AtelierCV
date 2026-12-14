(async () => {
  const host = window.location.hostname.toLowerCase();
  if (host !== 'linkedin.com' && !host.endsWith('.linkedin.com')) {
    return { ok: false, error: 'Open a LinkedIn profile page first.' };
  }
  const pathMatch = window.location.pathname.match(/^\/in\/([^/?#]+)/i);
  if (!pathMatch || !pathMatch[1]) {
    return { ok: false, error: 'Open a LinkedIn profile page (/in/...) first.' };
  }
  const slug = pathMatch[1];
  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  const SECTION_ANCHORS = [
    { id: 'about', heading: 'Summary' },
    { id: 'experience', heading: 'Experience' },
    { id: 'education', heading: 'Education' },
    { id: 'licenses_and_certifications', heading: 'Certifications' },
    { id: 'skills', heading: 'Skills' },
    { id: 'languages', heading: 'Languages' },
    { id: 'projects', heading: 'Projects' },
    { id: 'volunteering_experience', heading: 'Volunteering' },
    { id: 'recommendations', heading: 'Recommendations' },
    { id: 'honors_and_awards', heading: 'Awards' },
    { id: 'publications', heading: 'Publications' },
    { id: 'courses', heading: 'Courses' },
  ];

  const HEADING_TO_CANONICAL = [
    [/^(?:about|summary|acerca de|resumen|über mich|kurzprofil|à propos|over mij|samenvatting)$/i, 'Summary'],
    [/^(?:experience|experiencia|berufserfahrung|expérience|werkervaring)$/i, 'Experience'],
    [/^(?:education|educación|formación|ausbildung|formation|opleiding)$/i, 'Education'],
    [/^(?:licenses?\s*(?:&|and)\s*certifications?|certifications?|licencias y certificaciones|certificaciones|lizenzen & zertifikate|zertifikate|licences et certifications|certificaten)$/i, 'Certifications'],
    [/^(?:skills|habilidades|aptitudes|conocimientos|kenntnisse|fähigkeiten|compétences|vaardigheden)$/i, 'Skills'],
    [/^(?:languages|idiomas|sprachen|langues|talen)$/i, 'Languages'],
    [/^(?:projects|proyectos|projekte|projets|projecten)$/i, 'Projects'],
    [/^(?:volunteering(?:\s+experience)?|voluntariado|ehrenamt|bénévolat|vrijwilligerswerk)$/i, 'Volunteering'],
    [/^(?:recommendations|recomendaciones|empfehlungen|recommandations|aanbevelingen)$/i, 'Recommendations'],
    [/^(?:honors?\s*(?:&|and)\s*awards?|awards?|reconocimientos y premios|premios|auszeichnungen|prix|onderscheidingen)$/i, 'Awards'],
    [/^(?:publications|publicaciones|publikationen|publicaties)$/i, 'Publications'],
    [/^(?:courses|cursos|kurse|cours|cursussen)$/i, 'Courses'],
  ];

  const DETAIL_SLUG_TO_HEADING = {
    experience: 'Experience',
    education: 'Education',
    skills: 'Skills',
    certifications: 'Certifications',
    languages: 'Languages',
    projects: 'Projects',
    'volunteering-experiences': 'Volunteering',
    recommendations: 'Recommendations',
    honors: 'Awards',
    publications: 'Publications',
    courses: 'Courses',
  };

  const CORE_FALLBACK_SLUGS = [
    ['Experience', 'experience'],
    ['Education', 'education'],
    ['Skills', 'skills'],
    ['Languages', 'languages'],
    ['Certifications', 'certifications'],
    ['Projects', 'projects'],
    ['Volunteering', 'volunteering-experiences'],
  ];

  const NOISE_ANCHOR_IDS = new Set([
    'content_collections',
    'featured',
    'services',
    'analytics',
    'resources',
    'interests',
    'causes',
  ]);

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
    '[role="dialog"]',
    '.pvs-navigation__text',
    '.pvs-profile-actions',
    '.pv-top-card-v2-ctas',
    '.inline-show-more-text__button',
    '[data-testid="expandable-text-button"]',
    'button.artdeco-button',
    '[data-view-name="profile-card-cta"]',
    'button[aria-label*="Show all"]',
    'button[aria-label*="Mostrar todo"]',
    'button[aria-label*="Mostrar todas"]',
    'button[aria-label*="Alle anzeigen"]',
    'button[aria-label*="Tout afficher"]',
    'button[aria-label*="Alles weergeven"]',
  ].join(',');

  const TOP_SKILLS_RE =
    /^(?:top skills|top-kenntnisse|principales compétences|aptitudes principales|belangrijkste vaardigheden)$/i;
  const NOISE_HEADING_RE =
    /^(?:activity|actividad|aktivität|activité|activiteit|analytics|análisis|statistiken|statistiques|statistieken|resources|recursos|ressourcen|featured|destacado|im fokus|sélection|uitgelicht|interests|intereses|interessen|centres d'intérêt|interesses|people also viewed|more profiles for you|people you may know|suggested for you|suggest(?:ed|ions)|highlights|private to you|services|servicios)$/i;
  const EXPAND_TEXT_RE =
    /^(?:[….]{0,3}\s*)?(?:see more|show more|more|mostrar más|ver más|más|mehr anzeigen|voir plus|meer weergeven)$/i;
  const TRAILING_TRUNCATION_RE =
    /\s*(?:…|\.\.\.)\s*(?:see\s+more|show\s+more|more|ver\s+más|mostrar\s+más|más|mehr\s+anzeigen|voir\s+plus|meer\s+weergeven)\s*$/i;
  const HERO_NOISE_RE =
    /^(?:\d+(?:st|nd|rd|th)|he\/him|she\/her|they\/them|\(.*?\)|[\d,.+]+\s*(?:connections|followers|contactos|seguidores)|contact info|información de contacto|kontaktinfo|coordonnées|contactgegevens|open to|message|connect|follow|more)$/i;

  function matchCanonicalHeading(line) {
    const cleaned = (line || '').replace(/[:\-–—_]+$/, '').trim();
    for (const [regex, canonical] of HEADING_TO_CANONICAL) {
      if (regex.test(cleaned)) return canonical;
    }
    return null;
  }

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

  function shouldSkipElement(el) {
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
      if (!normalized || EXPAND_TEXT_RE.test(normalized)) return;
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
      if (node.nodeType !== 1 || shouldSkipElement(node)) return;
      if (node.tagName === 'BR') {
        flush();
        return;
      }
      const isBlock = BLOCK_TAGS.has(node.tagName);
      if (isBlock) flush();
      for (const child of Array.from(node.childNodes || [])) walk(child);
      if (isBlock) flush();
    };
    walk(rootEl);
    flush();
    return lines;
  }

  function clickVisibleExpandButtons(rootEl, clickedSet) {
    let clickedAny = false;
    const candidates = Array.from(
      rootEl.querySelectorAll(
        '.inline-show-more-text__button, button.lt-line-clamp__more, [data-testid="expandable-text-button"], button, [role="button"]',
      ),
    );
    for (const btn of candidates) {
      if (!(btn instanceof HTMLElement) || clickedSet.has(btn)) continue;
      if (btn.closest('nav, aside, footer, .pv-top-card-v2-ctas, .pvs-profile-actions')) continue;
      if (btn.tagName === 'A' || btn.closest('a[href]')) continue;
      if (btn.getAttribute('aria-haspopup') === 'true') continue;
      const aria = btn.getAttribute('aria-label') || '';
      if (/more actions|más acciones|weitere aktionen|plus d['’]actions|meer acties/i.test(aria)) {
        continue;
      }
      const explicit =
        btn.classList.contains('inline-show-more-text__button') ||
        btn.classList.contains('lt-line-clamp__more') ||
        btn.getAttribute('data-testid') === 'expandable-text-button';
      const label = (btn.innerText || btn.textContent || '').trim();
      if (!explicit && !EXPAND_TEXT_RE.test(label)) continue;

      // Guard bare "more"/"más" buttons without ellipsis so hero action triggers are never clicked
      const isBareMore = /^(?:more|más)$/i.test(label);
      if (isBareMore && !explicit) {
        const parentText = (btn.parentElement?.innerText || '').trim();
        if (!parentText.includes('…') && !parentText.includes('...')) continue;
      }

      clickedSet.add(btn);
      btn.click();
      clickedAny = true;
    }
    return clickedAny;
  }

  function splitAboutAndTopSkills(lines) {
    const summaryLines = [];
    const topSkillLines = [];
    let inTopSkills = false;
    for (const line of lines) {
      if (TOP_SKILLS_RE.test(line)) {
        inTopSkills = true;
        continue;
      }
      if (inTopSkills) topSkillLines.push(line);
      else summaryLines.push(line);
    }
    return { summaryLines, topSkillLines };
  }

  function cleanHeroLocation(raw) {
    return (raw || '')
      .replace(/\s*[·|]\s*(?:Contact info|Información de contacto|Kontaktinfo|Coordonnées|Contactgegevens).*$/i, '')
      .trim();
  }

  function extractHeroHints(heroEl, heroLines, fallbackTitle) {
    const h1 = (heroEl || document).querySelector('h1');
    const rawName = ((h1 && (h1.innerText || h1.textContent)) || fallbackTitle || '')
      .replace(/\s*\((?:He\/Him|She\/Her|They\/Them)\)\s*/gi, ' ')
      .replace(/\s{2,}/g, ' ')
      .trim();

    const headlineEl = (heroEl || document).querySelector(
      '.text-body-medium.break-words, [data-generated-suggestion-target]',
    );
    let headline = ((headlineEl && extractCleanLines(headlineEl).join(' ')) || '').trim();
    if (!headline) {
      headline =
        heroLines.find(
          (l) => l !== rawName && !HERO_NOISE_RE.test(l) && l.length >= 6 && l.length <= 200,
        ) || '';
    }

    const locEl = (heroEl || document).querySelector(
      '.text-body-small.inline.t-black--light.break-words',
    );
    let location = cleanHeroLocation(locEl ? extractCleanLines(locEl).join(' ') : '');
    if (!location) {
      const locLine = heroLines.find(
        (l) =>
          /(?:Contact info|Información de contacto|Kontaktinfo|Coordonnées|Contactgegevens)/i.test(l) ||
          (/,\s*[A-Za-zÀ-ÿ\s]{2,}/.test(l) && l !== rawName && l !== headline && l.length <= 90),
      );
      location = cleanHeroLocation(locLine);
    }
    if (/^(?:Contact info|Información de contacto)$/i.test(location)) location = '';

    return {
      ...(rawName ? { fullName: rawName.slice(0, 120) } : {}),
      ...(headline ? { headline: headline.slice(0, 220) } : {}),
      ...(location ? { location: location.slice(0, 160) } : {}),
    };
  }

  async function captureInlineContact(rootEl) {
    try {
      const contactTrigger = rootEl.querySelector(
        'a#top-card-text-details-contact-info, a[href*="/overlay/contact-info"]',
      );
      if (!(contactTrigger instanceof HTMLElement)) return undefined;
      contactTrigger.click();
      const started = Date.now();
      let modal = null;
      while (Date.now() - started < 2400) {
        modal =
          document.querySelector('.pv-contact-info') ||
          document.querySelector('[role="dialog"] .artdeco-modal__content') ||
          document.querySelector('[role="dialog"]') ||
          document.querySelector('dialog[open]') ||
          document.querySelector('[aria-modal="true"]');
        if (
          modal &&
          (modal.querySelector('a[href^="mailto:"], a[href*="linkedin.com/in/"], a[href^="http"]') ||
            (modal.innerText || '').trim().length > 24)
        ) {
          break;
        }
        await sleep(150);
      }
      if (!modal) return undefined;

      const rawText = modal.innerText || modal.textContent || '';
      const mailLink = modal.querySelector('a[href^="mailto:"]');
      let email = mailLink ? (mailLink.getAttribute('href') || '').replace(/^mailto:/i, '').trim() : '';
      if (!email) {
        const m = rawText.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
        if (m) email = m[0].trim();
      }
      let phone = '';
      const phoneSec = modal.querySelector('.ci-phone, section[class*="phone"]');
      if (phoneSec) {
        const num = extractCleanLines(phoneSec).find((l) => /\+?\d[\d\s().-]{6,}\d/.test(l));
        if (num) phone = num.replace(/\s*\((?:mobile|work|home|móvil|trabajo|mobiel|privat)\)\s*/gi, '').trim();
      }

      let website = '';
      let githubUrl = '';
      let linkedinUrl = '';
      const links = [];
      const seenUrls = new Set();
      for (const a of Array.from(modal.querySelectorAll('a[href]'))) {
        const href = (a.href || a.getAttribute('href') || '').trim();
        if (!/^https?:\/\//i.test(href)) continue;
        let parsed;
        try { parsed = new URL(href); } catch { continue; }
        const h = parsed.hostname.toLowerCase();
        if (h === 'linkedin.com' || h.endsWith('.linkedin.com')) {
          if (/^\/in\/[^/?#]+/i.test(parsed.pathname) && !linkedinUrl) {
            linkedinUrl = `${parsed.origin}${parsed.pathname}`;
          }
          continue;
        }
        const cleanHref = parsed.toString();
        if (seenUrls.has(cleanHref)) continue;
        seenUrls.add(cleanHref);
        if (h === 'github.com' || h.endsWith('.github.com')) {
          if (!githubUrl) githubUrl = cleanHref;
          continue;
        }
        if (!website) website = cleanHref;
        else links.push({ label: (a.textContent || '').trim().slice(0, 40) || h.replace(/^www\./, ''), url: cleanHref });
      }

      const dismiss = document.querySelector(
        'button[aria-label="Dismiss"], button[aria-label="Cerrar"], button[aria-label="Schließen"], button[aria-label="Fermer"], button[aria-label="Sluiten"], .artdeco-modal__dismiss',
      );
      if (dismiss instanceof HTMLElement) dismiss.click();
      else document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      await sleep(150);

      if (!email && !phone && !website && !githubUrl && links.length === 0) return undefined;
      return { email, phone, website, githubUrl, linkedinUrl, links: links.slice(0, 8) };
    } catch {
      return undefined;
    }
  }

  function parseScreenTopToBottom(rootEl) {
    const allScreenLines = extractCleanLines(rootEl);
    const screenHeroLines = [];
    const screenSections = {};
    let activeHeading = null;
    let inEmbeddedTopSkills = false;
    const embeddedSkills = [];

    for (const line of allScreenLines) {
      if (NOISE_HEADING_RE.test(line)) {
        activeHeading = '__NOISE__';
        inEmbeddedTopSkills = false;
        continue;
      }
      const canonical = matchCanonicalHeading(line);
      if (canonical) {
        activeHeading = canonical;
        inEmbeddedTopSkills = false;
        if (!screenSections[canonical]) screenSections[canonical] = [];
        continue;
      }
      if (activeHeading === 'Summary' && TOP_SKILLS_RE.test(line)) {
        inEmbeddedTopSkills = true;
        continue;
      }
      if (activeHeading === '__NOISE__') continue;
      if (inEmbeddedTopSkills) {
        embeddedSkills.push(line);
        continue;
      }
      if (!activeHeading) {
        screenHeroLines.push(line);
      } else {
        screenSections[activeHeading].push(line);
      }
    }

    if (embeddedSkills.length > 0 && (!screenSections.Skills || screenSections.Skills.length === 0)) {
      screenSections.Skills = embeddedSkills;
    }
    return { screenHeroLines, screenSections };
  }

  const root = document.querySelector('main') || document.body;
  if (!root) return { ok: false, error: 'Could not read LinkedIn profile page.' };

  // Step A: Human-like dynamic scroll down to true bottom, expanding "... more" at EVERY step
  const savedScrollY = window.scrollY;
  const clickedExpandSet = new WeakSet();
  try {
    let stableBottomHits = 0;
    let cursorY = 0;
    for (let step = 0; step < 16; step += 1) {
      const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      cursorY = Math.min(maxScroll, cursorY + Math.max(480, Math.floor(window.innerHeight * 0.85)));
      window.scrollTo({ top: cursorY, behavior: 'instant' });
      await sleep(220);
      clickVisibleExpandButtons(root, clickedExpandSet);
      const newMax = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      if (cursorY >= newMax - 20) {
        stableBottomHits += 1;
        if (stableBottomHits >= 2) break;
      } else {
        stableBottomHits = 0;
      }
    }
    if (clickVisibleExpandButtons(root, clickedExpandSet)) {
      await sleep(200);
    }
  } finally {
    window.scrollTo({ top: savedScrollY, behavior: 'instant' });
  }

  const rawTitle = (document.title || '')
    .replace(/\s*\|\s*LinkedIn.*$/i, '')
    .replace(/^\(\d+\)\s*/, '')
    .trim();

  // Step B: Selector-free top-to-bottom <main> scan + card scan + active-tab Contact Info
  const { screenHeroLines, screenSections } = parseScreenTopToBottom(root);

  const cardSelector = 'section, [data-view-name="profile-card"]';
  const usedSections = new Set();
  for (const noiseId of NOISE_ANCHOR_IDS) {
    const sec = document.getElementById(noiseId)?.closest(cardSelector);
    if (sec) usedSections.add(sec);
  }
  const allCards = Array.from(root.querySelectorAll(cardSelector));
  const heroCard = allCards.find(
    (card) => !usedSections.has(card) && !SECTION_ANCHORS.some((a) => card.querySelector(`#${a.id}`)),
  );
  let heroLines = [];
  if (heroCard) {
    usedSections.add(heroCard);
    heroLines = extractCleanLines(heroCard).filter((l) => !NOISE_HEADING_RE.test(l));
  }
  if (heroLines.length === 0) {
    heroLines = screenHeroLines;
  }

  const heroHints = extractHeroHints(heroCard || root, heroLines, rawTitle);
  const inlineContact = await captureInlineContact(root);

  // Step C: Merge anchor/card sections with top-to-bottom <main> sections (whichever is richer wins)
  const sectionsByHeading = { ...screenSections };
  let embeddedTopSkills = [];

  const ingestSectionLines = (canonical, rawLines) => {
    let secLines = rawLines;
    if (secLines.length > 0 && matchCanonicalHeading(secLines[0])) {
      secLines = secLines.slice(1);
    }
    if (canonical === 'Summary') {
      const split = splitAboutAndTopSkills(secLines);
      secLines = split.summaryLines;
      if (split.topSkillLines.length > 0 && embeddedTopSkills.length === 0) {
        embeddedTopSkills = split.topSkillLines;
      }
    }
    if (secLines.length === 0) return;
    const prevLen = (sectionsByHeading[canonical] || []).join('\n').length;
    if (secLines.join('\n').length >= prevLen) {
      sectionsByHeading[canonical] = secLines;
    }
  };

  for (const anchorDef of SECTION_ANCHORS) {
    const anchor = document.getElementById(anchorDef.id);
    const sec = anchor ? anchor.closest(cardSelector) || anchor.parentElement : null;
    if (!sec || usedSections.has(sec)) continue;
    usedSections.add(sec);
    ingestSectionLines(anchorDef.heading, extractCleanLines(sec));
  }

  for (const card of allCards) {
    if (usedSections.has(card)) continue;
    const secLines = extractCleanLines(card);
    if (secLines.length === 0 || NOISE_HEADING_RE.test(secLines[0])) continue;
    const h2Text = (card.querySelector('h2')?.innerText || '').trim();
    const canonical = matchCanonicalHeading(h2Text) || matchCanonicalHeading(secLines[0]);
    if (!canonical) continue;
    usedSections.add(card);
    ingestSectionLines(canonical, secLines);
  }

  if ((!sectionsByHeading.Skills || sectionsByHeading.Skills.length === 0) && embeddedTopSkills.length > 0) {
    sectionsByHeading.Skills = embeddedTopSkills;
  }

  const extraScreenBlocks = [];
  for (const card of allCards) {
    if (usedSections.has(card)) continue;
    const secLines = extractCleanLines(card);
    if (secLines.length === 0 || NOISE_HEADING_RE.test(secLines[0])) continue;
    if (secLines.length === 1 && secLines[0].length < 8) continue;
    extraScreenBlocks.push(secLines.join('\n'));
  }

  // Step D: Detect "Show all ..." /details/<section> sub-pages + core fallbacks
  const detailTargets = [];
  const seenHeadings = new Set();
  const slugLower = slug.toLowerCase();
  for (const link of Array.from(root.querySelectorAll('a[href]'))) {
    const href = link.getAttribute('href') || '';
    const match = href.match(/\/in\/([^/?#]+)\/details\/([a-z-]+)\/?/i);
    if (!match || !match[1] || !match[2] || match[1].toLowerCase() !== slugLower) continue;
    const heading = DETAIL_SLUG_TO_HEADING[match[2].toLowerCase()];
    if (!heading || seenHeadings.has(heading)) continue;
    seenHeadings.add(heading);
    try {
      const resolvedUrl = new URL(href, window.location.origin);
      detailTargets.push({ heading, url: `${resolvedUrl.origin}${resolvedUrl.pathname}` });
    } catch {
      // Ignore malformed hrefs
    }
    if (detailTargets.length >= 11) break;
  }

  const coreFallbackTargets = CORE_FALLBACK_SLUGS.map(([heading, detailSlug]) => ({
    heading,
    url: `${window.location.origin}/in/${slug}/details/${detailSlug}/`,
  }));

  // Step E: Profile avatar image URL on media.licdn.com
  let photoSrcUrl = '';
  const imgCandidates = Array.from(
    (heroCard || root).querySelectorAll(
      'img.pv-top-card-profile-picture__image--show, img.pv-top-card-profile-picture__image, button[aria-label*="photo" i] img, img[src*="media.licdn.com/dms/image"]',
    ),
  );
  for (const img of imgCandidates) {
    if (!(img instanceof HTMLImageElement)) continue;
    const src = (img.currentSrc || img.src || '').trim();
    if (!src.startsWith('https://media.licdn.com/')) continue;
    if (/ghost|company-logo|school-logo|profile-displaybackgroundimage/i.test(src)) continue;
    if (img.naturalWidth > 0 && img.naturalWidth < 64) continue;
    photoSrcUrl = src;
    break;
  }

  const assembledBlocks = [];
  if (heroLines.length > 0) assembledBlocks.push(heroLines.join('\n'));
  for (const a of SECTION_ANCHORS) {
    const lines = sectionsByHeading[a.heading];
    if (lines && lines.length > 0) assembledBlocks.push(`${a.heading}\n${lines.join('\n')}`);
  }
  for (const extraBlock of extraScreenBlocks) assembledBlocks.push(extraBlock);
  let bodyText = assembledBlocks.join('\n\n');
  if (bodyText.length < 40) bodyText = extractCleanLines(root).join('\n');

  const titleAlreadyIncluded =
    rawTitle && bodyText.slice(0, 240).toLowerCase().includes(rawTitle.toLowerCase());
  const quickText = `${rawTitle && !titleAlreadyIncluded ? `${rawTitle}\n` : ''}${bodyText}`
    .trim()
    .slice(0, 120000);

  if (quickText.length < 40 && detailTargets.length === 0) {
    return { ok: false, error: 'Not enough readable text yet. Scroll once and retry.' };
  }

  return {
    ok: true,
    slug,
    sourceUrl: `${window.location.origin}/in/${slug}/`,
    rawTitle,
    heroLines,
    heroHints,
    inlineContact,
    sectionsByHeading,
    extraScreenBlocks,
    detailTargets,
    coreFallbackTargets,
    contactInfoUrl: `${window.location.origin}/in/${slug}/overlay/contact-info/`,
    photoSrcUrl,
    text: quickText,
  };
})();
