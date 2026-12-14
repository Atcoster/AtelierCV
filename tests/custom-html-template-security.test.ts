import { describe, expect, it } from 'vite-plus/test';
import { exportCvToHtml } from '@/lib/export';
import { applyTemplateToDesign, SAMPLE_DEMO_PROFILE } from '@/lib/templates';
import { compileCustomTemplateToAst } from '@/lib/templates/html-template/compiler';
import { scopeCustomTemplateCss } from '@/lib/templates/html-template/css-scoper';
import { buildCustomHtmlTemplateFromDesign } from '@/lib/templates/html-template/from-clone';
import {
  parseAndSanitizeHtml,
  serializeSafeAstToHtml,
} from '@/lib/templates/html-template/sanitizer';
import type { CVDocument } from '@/types';

describe('Sandboxed Custom HTML+CSS Template Layer', () => {
  it('strips XSS tags, event handlers, javascript: URIs, and external/scripted CSS', () => {
    const dirtyHtml = `
      <div class="card" onclick="alert(1)" data-cv-section="summary">
        <script>fetch('https://evil.test')</script>
        <svg onload="alert(2)"><path d="M0 0"/></svg>
        <iframe srcdoc="<script>alert(3)</script>"></iframe>
        <img src="javascript:alert(4)" onerror="alert(5)" alt="bad" />
        <a href="javascript:alert(6)">bad link</a>
        <a href="https://example.com">safe link</a>
        <p>Clean Content</p>
      </div>
    `;
    const safeHtml = serializeSafeAstToHtml(parseAndSanitizeHtml(dirtyHtml));
    expect(safeHtml).not.toContain('<script');
    expect(safeHtml).not.toContain('evil.test');
    expect(safeHtml).not.toContain('<svg');
    expect(safeHtml).not.toContain('<iframe');
    expect(safeHtml).not.toContain('onclick');
    expect(safeHtml).not.toContain('onerror');
    expect(safeHtml).not.toContain('javascript:');
    expect(safeHtml).toContain('https://example.com');
    expect(safeHtml).toContain('Clean Content');

    const dirtyCss = `
      @import url("https://evil.test/steal.css");
      .card { background: url(https://evil.test/track.png); width: expression(alert(1)); color: var(--cv-primary); }
      body { font-size: 10pt; }
    `;
    const scopedCss = scopeCustomTemplateCss(dirtyCss, 'tpl-1');
    expect(scopedCss).not.toContain('@import');
    expect(scopedCss).not.toContain('evil.test');
    expect(scopedCss).not.toContain('expression(');
    expect(scopedCss).toContain('.cv-custom-scope[data-cv-scope="tpl-1"] .card');
    expect(scopedCss).toContain('var(--cv-primary)');
    expect(scopedCss).toContain('.cv-custom-scope[data-cv-scope="tpl-1"] {');
  });

  it('prevents prototype pollution and escapes profile values before AST parsing', () => {
    const design = applyTemplateToDesign('editorial-classic');
    const maliciousProfile = {
      ...SAMPLE_DEMO_PROFILE,
      personalDetails: {
        ...SAMPLE_DEMO_PROFILE.personalDetails,
        fullName: '<img src=x onerror=alert(1)>Elena',
      },
    };
    const tpl =
      '<h1>{{fullName}}</h1><span>{{constructor.constructor}}</span><span>{{__proto__.polluted}}</span>';
    const html = serializeSafeAstToHtml(
      compileCustomTemplateToAst(tpl, maliciousProfile, design),
    );
    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;Elena');
    expect(html).not.toContain('<img');
    expect(html).toContain('<span></span>');
  });

  it('generates live token starter from clone, clears on built-in template switch, and bypasses in ATS mode', () => {
    const base = applyTemplateToDesign('premium-nordic-slate');
    const customTpl = buildCustomHtmlTemplateFromDesign(base, 'Cloned Studio');
    expect(customTpl.html).toContain('data-cv-section="workExperience"');
    expect(customTpl.css).toContain('var(--cv-primary)');

    const withCustom = { ...base, customHtmlTemplate: customTpl };
    const switched = applyTemplateToDesign('minimal-swiss', withCustom);
    expect(switched.customHtmlTemplate).toBeUndefined();

    const now = new Date().toISOString();
    const cv: CVDocument = {
      id: 'cv-custom-html',
      userId: 'user-1',
      title: 'Elena Vance CV',
      targetRole: 'Design Engineer',
      targetCompany: 'Helvetia',
      jobAnalysisId: null,
      templateId: 'premium-nordic-slate',
      profileSnapshot: SAMPLE_DEMO_PROFILE,
      designConfig: withCustom,
      atsReport: null,
      isDemo: false,
      createdAt: now,
      updatedAt: now,
    };

    const customExport = exportCvToHtml(cv);
    expect(customExport).toContain('data-cv-scope="export-sheet"');
    expect(customExport).toContain('Elena Vance');

    const atsExport = exportCvToHtml({
      ...cv,
      designConfig: { ...withCustom, atsFriendlyMode: true },
    });
    expect(atsExport).not.toContain('data-cv-scope="export-sheet"');
    expect(atsExport).toContain('<main class="sheet">');
  });
});
